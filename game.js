// URBAN LIFE 3D V7
// INTEGRAÇÃO E JOGABILIDADE

(function (U) {
  "use strict";

  const T = THREE;

  let initialized = false;
  let running = false;
  let paused = false;

  let activeCar = null;
  let speed = 0;
  let lateral = 0;
  let steering = 0;
  let nitro = 100;
  let boosting = false;

  let jumpHeight = 0;
  let vertical = 0;
  let jumpHeld = false;

  let cameraMode = 0;
  let previousTime = 0;
  let audio = null;

  const movement = new T.Vector3();
  const desiredCamera = new T.Vector3();
  const cameraOrigin = new T.Vector3();
  const cameraDirection = new T.Vector3();
  const cameraLook = new T.Vector3();
  const collisionPoint = new T.Vector3();
  const expandedBox = new T.Box3();
  const ray = new T.Ray();

  function notice(text) {
    U.controls.notify(text);
  }

  function blocked(position, radius, ignoredCar = null) {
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
        Math.abs(position.x - object.x) < object.w / 2 + radius &&
        Math.abs(position.z - object.z) < object.d / 2 + radius
      ) {
        return true;
      }
    }

    return U.vehicles.blocked(position, radius, ignoredCar);
  }

  function tryMove(object, dx, dz, radius, ignoredCar = null) {
    const oldX = object.position.x;
    const oldZ = object.position.z;

    movement.set(oldX + dx, object.position.y, oldZ + dz);

    if (!blocked(movement, radius, ignoredCar)) {
      object.position.x = movement.x;
      object.position.z = movement.z;
      return true;
    }

    return false;
  }

  function interact() {
    if (activeCar) {
      if (Math.abs(speed) > 2) {
        notice("Pare o veículo para sair.");
        return;
      }

      const car = activeCar;
      const angle = car.rotation.y;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);

      let exitPosition = null;

      for (const side of [1, -1]) {
        movement.set(
          car.position.x + cos * side * 2.8,
          0,
          car.position.z - sin * side * 2.8
        );

        if (!blocked(movement, 0.4, car)) {
          exitPosition = movement.clone();
          break;
        }
      }

      if (!exitPosition) {
        notice("Não há espaço para sair aqui.");
        return;
      }

      activeCar = null;
      speed = 0;
      lateral = 0;
      steering = 0;

      U.character.exitVehicle(exitPosition, angle);
      U.controls.setDriving(false);
      notice("Você saiu do veículo.");
      return;
    }

    const car = U.vehicles.nearest(U.player.position, 5);

    if (!car) {
      notice("Aproxime-se de um veículo.");
      return;
    }

    activeCar = car;
    speed = 0;
    lateral = 0;
    steering = 0;
    jumpHeight = 0;
    vertical = 0;
    jumpHeld = false;

    U.character.enterVehicle();
    U.controls.setDriving(true, car);

    notice("Entrou no " + car.userData.name);
  }

  function changeCamera() {
    cameraMode = (cameraMode + 1) % 3;

    const names = ["Normal", "Distante", "Próxima"];
    notice("Câmera: " + names[cameraMode]);
  }

  function horn() {
    if (!activeCar) return;

    try {
      const AudioClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioClass) {
        notice("Áudio indisponível neste navegador.");
        return;
      }

      if (!audio) audio = new AudioClass();

      if (audio.state === "suspended") {
        audio.resume().catch(() => {});
      }

      const now = audio.currentTime;
      const gain = audio.createGain();

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.055, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

      gain.connect(audio.destination);

      for (const frequency of [360, 455]) {
        const oscillator = audio.createOscillator();

        oscillator.type = "sawtooth";
        oscillator.frequency.value = frequency;
        oscillator.connect(gain);
        oscillator.start(now);
        oscillator.stop(now + 0.42);
        oscillator.onended = () => oscillator.disconnect();
      }

      setTimeout(() => gain.disconnect(), 600);
    } catch (error) {
      notice("Não foi possível tocar a buzina.");
    }
  }

  function reset() {
    activeCar = null;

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

    notice("Posição reiniciada.");
  }

  function setPaused(value) {
    paused = Boolean(value);
    previousTime = 0;
  }

  function updateWalking(dt, input) {
    const player = U.player;

    const targetSpeed =
      input.forward *
      (input.sprint ? U.character.settings.runSpeed : U.character.settings.walkSpeed);

    speed += (targetSpeed - speed) * (1 - Math.exp(-12 * dt));

    player.rotation.y += input.turn * U.character.settings.turnSpeed * dt;

    if (input.jump && !jumpHeld && jumpHeight <= 0) {
      vertical = U.character.settings.jumpForce;
      jumpHeight = 0.001;
    }

    jumpHeld = input.jump;

    if (jumpHeight > 0 || vertical > 0) {
      vertical -= U.character.settings.gravity * dt;
      jumpHeight += vertical * dt;

      if (jumpHeight <= 0) {
        jumpHeight = 0;
        vertical = 0;
      }
    }

    const angle = player.rotation.y;
    const dx = -Math.sin(angle) * speed * dt;
    const dz = -Math.cos(angle) * speed * dt;

    if (!tryMove(player, dx, dz, U.character.settings.radius)) {
      speed = 0;
    }

    player.position.y = U.character.settings.startY + jumpHeight;

    U.character.update(dt, {
      speed,
      turn: input.turn,
      airborne: jumpHeight > 0,
      vertical,
      jumpHeight,
      groundY: 0
    });
  }

  function updateDriving(dt, input) {
    const car = activeCar;
    const data = car.userData;
    const sand = car.position.x > U.world.beachStart;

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
        const acceleration = sand ? 8 : data.acceleration;
        speed += (boosting ? 27 : acceleration) * input.forward * dt;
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

    speed -= speed * Math.abs(speed) * 0.003 * dt;

    if (speed > maxSpeed) {
      speed = Math.max(maxSpeed, speed - 18 * dt);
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

    lateral = T.MathUtils.clamp(lateral, -13, 13);

    const angle = car.rotation.y;

    const dx =
      (-Math.sin(angle) * speed + Math.cos(angle) * lateral) * dt;

    const dz =
      (-Math.cos(angle) * speed - Math.sin(angle) * lateral) * dt;

    if (!tryMove(car, dx, dz, 2.1, car)) {
      speed = 0;
      lateral = 0;
    }

    const braking = input.forward < 0 || input.drift;

    U.vehicles.update(car, speed, steering, braking, dt);
  }

  function updateCamera(target, dt) {
    const angle = target.rotation.y;
    const driving = Boolean(activeCar);

    const distances = [6.75, 9.7, 5.05];
    const heights = [2.87, 4.15, 2.23];

    const distance = driving
      ? distances[cameraMode] + Math.abs(speed) * 0.035
      : [5.3, 7.5, 4.1][cameraMode];

    const height = driving
      ? heights[cameraMode]
      : [3.1, 4.1, 2.4][cameraMode];

    cameraOrigin.set(
      target.position.x,
      target.position.y + (driving ? 1.05 : 1.35),
      target.position.z
    );

    desiredCamera.set(
      target.position.x + Math.sin(angle) * distance,
      target.position.y + height,
      target.position.z + Math.cos(angle) * distance
    );

    cameraDirection.subVectors(desiredCamera, cameraOrigin);

    const fullDistance = cameraDirection.length();

    if (fullDistance > 0.001) {
      cameraDirection.normalize();
      ray.set(cameraOrigin, cameraDirection);

      let closest = fullDistance;

      for (const building of U.world.buildings) {
        expandedBox.copy(building.box).expandByScalar(0.35);

        if (ray.intersectBox(expandedBox, collisionPoint)) {
          const hitDistance = cameraOrigin.distanceTo(collisionPoint);

          if (hitDistance < closest) {
            closest = hitDistance;
          }
        }
      }

      if (closest < fullDistance) {
        desiredCamera.copy(cameraOrigin).addScaledVector(
          cameraDirection,
          Math.max(0.3, closest - 0.24)
        );
      }
    }

    U.camera.position.lerp(
      desiredCamera,
      1 - Math.exp(-8 * dt)
    );

    const ahead = driving
      ? 1.65 + Math.abs(speed) * 0.029
      : 0.35;

    cameraLook.set(
      target.position.x - Math.sin(angle) * ahead,
      target.position.y + (driving ? 1.19 : 1.35),
      target.position.z - Math.cos(angle) * ahead
    );

    U.camera.lookAt(cameraLook);

    const targetFov = driving
      ? 60 + Math.min(Math.abs(speed) * 0.26, 11) + (boosting ? 5 : 0)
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

    if (!previousTime) previousTime = now;

    const dt = Math.min((now - previousTime) / 1000, 0.05);
    previousTime = now;

    if (
      paused ||
      document.hidden ||
      innerHeight > innerWidth ||
      U.contextLost
    ) {
      previousTime = 0;
      return;
    }

    const input = U.controls.input;

    if (activeCar) {
      updateDriving(dt, input);
    } else {
      boosting = false;
      updateWalking(dt, input);
    }

    const target = activeCar || U.player;

    U.world.update(dt, target);
    U.missions.update(dt, target, activeCar);

    updateCamera(target, dt);

    U.engine.update(target, dt);

    const missionData = U.missions.getHUDData();

    U.controls.update(dt, {
      ...missionData,
      target,
      activeCar,
      speed,
      nitro,
      boosting,
      nearCar: !activeCar &&
        Boolean(U.vehicles.nearest(U.player.position, 5))
    });
  }

  U.init = async function () {
        for (const name of [
      "engine", "world", "vehicles",
      "character", "controls", "missions"
    ]) {
      if (!U[name] || typeof U[name].init !== "function") {
        throw new Error(
          "Módulo não inicializado: " + name +
          ". Confira se o arquivo está completo."
        );
      }
        }
    if (initialized) return;

    U.engine.init();
    U.world.init();
    U.vehicles.init();
    U.character.init();

    U.controls.init({
      interact,
      camera: changeCamera,
      horn,
      reset,
      pause: setPaused
    });

    U.missions.init();

    U.camera.lookAt(3, 1.4, 8);
    U.renderer.render(U.scene, U.camera);

    initialized = true;

    console.log("Urban Life 3D | Integração inicial concluída");
  };

  U.start = async function () {
    if (!initialized) {
      throw new Error("O jogo ainda não foi inicializado.");
    }

    if (running) return;

    running = true;
    previousTime = 0;

    U.engine.resize();
    requestAnimationFrame(frame);
  };

  U.modules.game = true;

  console.log("Urban Life 3D | Game V7 carregado");

})(window.Urban);
