/** Free Render services have no scheduler, so the site runs its own daily upkeep there. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.RENDER) return;
  const run = async () => {
    try {
      const { runDaily } = await import("@/lib/maintenance");
      await runDaily();
    } catch (e) { console.error("Daily upkeep failed:", (e as Error).message); }
  };
  setTimeout(run, 60_000).unref();
  setInterval(run, 3_600_000).unref();
}
