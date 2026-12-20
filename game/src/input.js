// Keyboard and mouse, both live at once. Arrows or A/D bank, W/S pitch,
// Shift/Ctrl (or R/F) throttle, V flaps, G gear, C camera, P pause,
// M mute, 1-6 pick a sortie on the title screen, Enter launches.
export function makeInput(canvas) {
  const input = {
    left: false, right: false, up: false, down: false,
    throttleUp: false, throttleDown: false,
    mouseX: 0, mouseY: 0, wheel: 0,
    pressed: new Set(),
  };
  const keys = {
    ArrowLeft: "left", KeyA: "left",
    ArrowRight: "right", KeyD: "right",
    ArrowUp: "up", KeyW: "up",
    ArrowDown: "down", KeyS: "down",
    ShiftLeft: "throttleUp", ShiftRight: "throttleUp", KeyR: "throttleUp",
    ControlLeft: "throttleDown", ControlRight: "throttleDown", KeyF: "throttleDown",
  };
  window.addEventListener("keydown", (event) => {
    if (keys[event.code]) {
      input[keys[event.code]] = true;
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
  });
  window.addEventListener("keyup", (event) => {
    if (keys[event.code]) input[keys[event.code]] = false;
  });
  canvas.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    input.mouseY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
  });
  canvas.addEventListener("pointerleave", () => {
    input.mouseX = 0;
    input.mouseY = 0;
  });
  canvas.addEventListener("wheel", (event) => {
    input.wheel += event.deltaY < 0 ? 0.045 : -0.045;
    event.preventDefault();
  }, { passive: false });
  input.take = (code) => {
    if (input.pressed.has(code)) {
      input.pressed.delete(code);
      return true;
    }
    return false;
  };
  input.clearPressed = () => input.pressed.clear();
  return input;
}
