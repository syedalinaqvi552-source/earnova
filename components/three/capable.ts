let answer: boolean | undefined;
/** Test switch: adding ?3d=force to an address turns 3D on even where it would normally be skipped. */
export const forced = () => { try { if (/[?&]3d=force/.test(location.search)) sessionStorage.setItem("3d", "force"); return sessionStorage.getItem("3d") === "force"; } catch { return false; } };
/** Live 3D is an extra. It is skipped for reduced motion, data saver, weak hardware and browsers without a real GPU. */
export function capable() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (answer !== undefined) return answer;
  if (forced()) return (answer = true);
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (n.connection?.saveData || (n.deviceMemory ?? 8) <= 2 || (n.hardwareConcurrency ?? 8) <= 2) return (answer = false);
  const gl = document.createElement("canvas").getContext("webgl2"); if (!gl) return (answer = false);
  const info = gl.getExtension("WEBGL_debug_renderer_info"), name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension("WEBGL_lose_context")?.loseContext();
  return (answer = !/swiftshader|llvmpipe|software|basic render/i.test(name));
}
export const idle = (f: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 300));
