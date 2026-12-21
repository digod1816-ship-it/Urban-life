// URBAN LIFE 3D
// GAME.JS — INTEGRAÇÃO REFEITA

(function (U) {
  "use strict";

  const T = THREE;

  let initialized = false;
  let running = false;
  let paused = false;

  let car = null;
  let speed = 0;
  let lateral = 0;
  let steering = 0;
  let nitro = 100;
  let boosting = false;

  let jumpHeight = 0;
  let vertical = 0;
  let jumpHeld = false;

  let cameraMode = 0;
  let lastFrame = 0;
  let hornAudio = null;

  const movePoint = new T.Vector3();
  const origin = new T.Vector3();
  const desired = new T.Vector3();
  const direction = new T.Vector3();
  const lookPoint = new T.Vector3();
  const hitPoint = new T.Vector3();
  const box = new T.Box3();
  const ray = new T.Ray();

  function notify(text) {
    if (U.controls && U.controls.notify) {
      U.controls.notify(text);
    }
  }

  function checkModules() {
    const names = [
      "engine",
      "world",
      "vehicles",
      "character",
      "controls",
      "missions"
    ];

    for (const name of names) {
      if (
        !U[name] ||
        typeof U[name].init !== "function"
      ) {
        throw new Error(
          "Módulo não carregado: " + name +
          ". Confira o arquivo " + name + ".js"
        );
      }
    }
  }

  function initModule(name, callback) {
    try {
      callback();
    } catch (error) {
      throw new Error(
        "Erro em " + name + ": " +
        (error.message || error)
      );
    }
  }

  function blocked(position, radius, ignoreCar = null) {
    const bounds = U.world.bounds;

    if (
      position.x < bounds.minX ||
      position.x > bounds.maxX ||
      position.z < bounds.minZ ||
      position.z > bounds.maxZ
    ) {
      return true;
    }

    for (const object of U.world.obstacles) {
      if (
        Math.abs(position.x - object.x) <
          object.w / 2 + radius &&
        Math.abs(position.z - object.z) <
          object.d / 2 + radius
      ) {
        return true;
      }
    }

    return U.vehicles.blocked(
      position,
      radius,
      ignoreCar
    );
  }

  function move(object, dx, dz, radius, ignoreCar = null) {
    movePoint.set(
      object.position.x + dx,
      object.position.y,
      object.position.z + dz
    );

    if (blocked(movePoint, radius, ignoreCar)) {
      return false;
    }

    object.position.x = movePoint.x;
    object.position.z = movePoint.z;

    return true;
  }

  function interact() {
    if (car) {
      if (Math.abs(speed) > 2) {
        notify("Pare o veículo para sair.");
        return;
      }

      const oldCar = car;
      const angle = oldCar.rotation.y;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);

      let exit = null;

      for (const side of [1, -1]) {
        movePoint.set(
          oldCar.position.x + cos * side * 2.8,
          0,
          oldCar.position.z - sin * side * 2.8
        );

        if (!blocked(movePoint, 0.4, oldCar)) {
          exit = movePoint.clone();
          break;
        }
      }

      if (!exit) {
        notify("Não há espaço para sair aqui.");
        return;
      }

      car = null;
      speed = 0;
      lateral = 0;
      steering = 0;
      boosting = false;

      U.character.exitVehicle(exit, angle);
      U.controls.setDriving(false);

      notify("Você saiu do veículo.");
      return;
    }

    const nearest = U.vehicles.nearest(
      U.player.position,
      5
    );

    if (!nearest) {
      notify("Aproxime-se de um veículo.");
      return;
    }

    car = nearest;
    speed = 0;
    lateral = 0;
    steering = 0;
    jumpHeight = 0;
    vertical = 0;
    jumpHeld = false;

    U.character.enterVehicle();
    U.controls.setDriving(true, car);

    notify("Entrou no " + car.userData.name);
  }

  function changeCamera() {
    cameraMode = (cameraMode + 1) % 3;

    const names = [
      "Normal",
      "Distante",
      "Próxima"
    ];

    notify("Câmera: " + names[cameraMode]);
  }

  function horn() {
    if (!car) return;

    try {
      const AudioClass =
        window.AudioContext ||
        window.webkitAudioContext;

      if (!AudioClass) {
        notify("Áudio indisponível.");
        return;
      }

      if (!hornAudio) {
        hornAudio = new AudioClass();
      }

      if (hornAudio.state === "suspended") {
        hornAudio.resume().catch(() => {});
      }

      const now = hornAudio.currentTime;
      const gain = hornAudio.createGain();

      gain.gain.setValueAtTime(0.0001, now);

      gain.gain.exponentialRampToValueAtTime(
        0.055,
        now + 0.03
      );

      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + 0.4
      );

      gain.connect(hornAudio.destination);

      for (const frequency of [360, 455]) {
        const oscillator =
          hornAudio.createOscillator();

        oscillator.type = "sawtooth";
        oscillator.frequency.value = frequency;

        oscillator.connect(gain);
        oscillator.start(now);
        oscillator.stop(now + 0.42);

        oscillator.onended = () => {
          oscillator.disconnect();
        };
      }

      setTimeout(() => gain.disconnect(), 600);
    } catch (error) {
      notify("Não foi possível tocar a buzina.");
    }
  }

  function reset() {
    car = null;
    speed = 0;
    lateral = 0;
    steering = 0;
    nitro = 100;
    boosting = false;

    jumpHeight = 0;
    vertical = 0;
    jumpHeld = false;

    U.vehicles.reset();
    U.character.reset();
    U.missions.reset();
    U.controls.setDriving(false);

    U.camera.position.set(3, 3.6, 13);
    U.camera.lookAt(3, 1.4, 8);

    notify("Posição reiniciada.");
  }

  function setPaused(value) {
    paused = Boolean(value);
    lastFrame = 0;
  }

  function walk(dt, input) {
    const player = U.player;
    const settings = U.character.settings;

    const targetSpeed =
      input.forward *
      (input.sprint
        ? settings.runSpeed
        : settings.walkSpeed);

    speed +=
      (targetSpeed - speed) *
      (1 - Math.exp(-12 * dt));

    player.rotation.y +=
      input.turn * settings.turnSpeed * dt;

    if (
      input.jump &&
      !jumpHeld &&
      jumpHeight <= 0
    ) {
      vertical = settings.jumpForce;
      jumpHeight = 0.001;
    }

    jumpHeld = input.jump;

    if (jumpHeight > 0 || vertical > 0) {
      vertical -= settings.gravity * dt;
      jumpHeight += vertical * dt;

      if (jumpHeight <= 0) {
        jumpHeight = 0;
        vertical = 0;
      }
    }

    const angle = player.rotation.y;

    const dx =
      -Math.sin(angle) * speed * dt;

    const dz =
      -Math.cos(angle) * speed * dt;

    if (!move(player, dx, dz, settings.radius)) {
      speed = 0;
    }

    player.position.y =
      settings.startY + jumpHeight;

    U.character.update(dt, {
      speed,
      turn: input.turn,
      airborne: jumpHeight > 0,
      vertical,
      jumpHeight,
      groundY: 0
    });
  }

  function drive(dt, input) {
    const data = car.userData;
    const sand =
      car.position.x > U.world.beachStart;

    boosting =
      input.boost &&
      input.forward > 0 &&
      speed > 3 &&
      nitro > 0;

    if (boosting) {
      nitro = Math.max(0, nitro - 24 * dt);
    } else if (!input.boost) {
      nitro = Math.min(100, nitro + 8 * dt);
    }

    const maxSpeed = sand
      ? 20
      : data.maxSpeed + (boosting ? 16 : 0);

    if (input.forward > 0) {
      if (speed < 0) {
        speed += 32 * input.forward * dt;
      } else {
        const acceleration =
          sand ? 8 : data.acceleration;

        speed +=
          (boosting ? 27 : acceleration) *
          input.forward * dt;
      }
    } else if (input.forward < 0) {
      if (speed > 0) {
        speed += 32 * input.forward * dt;
      } else {
        speed += 12 * input.forward * dt;
      }
    } else {
      speed *= Math.exp(-0.72 * dt);
    }

    speed -=
      speed * Math.abs(speed) * 0.003 * dt;

    if (speed > maxSpeed) {
      speed = Math.max(
        maxSpeed,
        speed - 18 * dt
      );
    }

    speed = Math.max(-12, speed);

    if (input.drift) {
      speed *= Math.exp(-1.15 * dt);
    }

    steering +=
      (input.turn - steering) *
      (1 - Math.exp(-8 * dt));

    const yaw =
      steering *
      (input.drift ? 2.35 : 1.55) *
      Math.min(Math.abs(speed) / 4, 1) *
      Math.sign(speed) *
      dt;

    car.rotation.y += yaw;

    lateral += speed * yaw;

    lateral *= Math.exp(
      -(input.drift ? 2.2 : 9) *
      (sand ? 0.7 : 1) *
      dt
    );

    lateral = T.MathUtils.clamp(
      lateral,
      -13,
      13
    );

    const angle = car.rotation.y;

    const dx = (
      -Math.sin(angle) * speed +
      Math.cos(angle) * lateral
    ) * dt;

    const dz = (
      -Math.cos(angle) * speed -
      Math.sin(angle) * lateral
    ) * dt;

    if (!move(car, dx, dz, 2.1, car)) {
      speed = 0;
      lateral = 0;
    }

    const braking =
      input.forward < 0 || input.drift;

    U.vehicles.update(
      car,
      speed,
      steering,
      braking,
      dt
    );
  }

  function updateCamera(target, dt) {
    const angle = target.rotation.y;
    const driving = Boolean(car);

    const distances = driving
      ? [6.75, 9.7, 5.05]
      : [5.3, 7.5, 4.1];

    const heights = driving
      ? [2.87, 4.15, 2.23]
      : [3.1, 4.1, 2.4];

    const distance =
      distances[cameraMode] +
      (driving ? Math.abs(speed) * 0.035 : 0);

    origin.set(
      target.position.x,
      target.position.y + (driving ? 1.05 : 1.35),
      target.position.z
    );

    desired.set(
      target.position.x + Math.sin(angle) * distance,
      target.position.y + heights[cameraMode],
      target.position.z + Math.cos(angle) * distance
    );

    direction.subVectors(desired, origin);

    const fullDistance = direction.length();

    if (fullDistance > 0.001) {
      direction.normalize();
      ray.set(origin, direction);

      let closest = fullDistance;

      for (const building of U.world.buildings) {
        box.copy(building.box).expandByScalar(0.35);

        if (ray.intersectBox(box, hitPoint)) {
          const distanceToHit =
            origin.distanceTo(hitPoint);

          if (distanceToHit < closest) {
            closest = distanceToHit;
          }
        }
      }

      if (closest < fullDistance) {
        desired.copy(origin).addScaledVector(
          direction,
          Math.max(0.3, closest - 0.24)
        );
      }
    }

    U.camera.position.lerp(
      desired,
      1 - Math.exp(-8 * dt)
    );

    const ahead = driving
      ? 1.65 + Math.abs(speed) * 0.029
      : 0.35;

    lookPoint.set(
      target.position.x - Math.sin(angle) * ahead,
      target.position.y + (driving ? 1.19 : 1.35),
      target.position.z - Math.cos(angle) * ahead
    );

    U.camera.lookAt(lookPoint);

    const targetFov = driving
      ? 60 +
        Math.min(Math.abs(speed) * 0.26, 11) +
        (boosting ? 5 : 0)
      : 64;

    if (Math.abs(U.camera.fov - targetFov) > 0.05) {
      U.camera.fov +=
        (targetFov - U.camera.fov) *
        (1 - Math.exp(-4 * dt));

      U.camera.updateProjectionMatrix();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);

    if (!running) return;

    if (!lastFrame) {
      lastFrame = now;
    }

    const dt = Math.min(
      (now - lastFrame) / 1000,
      0.05
    );

    lastFrame = now;

    if (
      paused ||
      document.hidden ||
      innerHeight > innerWidth ||
      U.contextLost
    ) {
      lastFrame = 0;
      return;
    }

    const input = U.controls.input;

    if (car) {
      drive(dt, input);
    } else {
      boosting = false;
      walk(dt, input);
    }

    const target = car || U.player;

    U.world.update(dt, target);
    U.missions.update(dt, target, car);

    updateCamera(target, dt);
    U.engine.update(target, dt);

    U.controls.update(dt, {
      ...U.missions.getHUDData(),
      target,
      activeCar: car,
      speed,
      nitro,
      boosting,
      nearCar: !car &&
        Boolean(
          U.vehicles.nearest(
            U.player.position,
            5
          )
        )
    });
  }

  U.init = async function () {
    if (initialized) return;

    checkModules();

    initModule("engine", () => {
      U.engine.init();
    });

    initModule("world", () => {
      U.world.init();
    });

    initModule("vehicles", () => {
      U.vehicles.init();
    });

    initModule("character", () => {
      U.character.init();
    });

    initModule("controls", () => {
      U.controls.init({
        interact,
        camera: changeCamera,
        horn,
        reset,
        pause: setPaused
      });
    });

    initModule("missions", () => {
      U.missions.init();
    });

    initModule("renderização", () => {
      U.camera.lookAt(3, 1.4, 8);
      U.renderer.render(U.scene, U.camera);
    });

    initialized = true;

    console.log(
      "Urban Life 3D | Jogo inicializado"
    );
  };

  U.start = async function () {
    if (!initialized) {
      throw new Error(
        "O jogo ainda não foi inicializado."
      );
    }

    if (running) return;

    running = true;
    lastFrame = 0;

    U.engine.resize();
    requestAnimationFrame(frame);
  };

  U.modules.game = true;

  console.log(
    "Urban Life 3D | game.js carregado"
  );

})(window.Urban);
