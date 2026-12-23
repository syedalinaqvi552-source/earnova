"use client";
export const ConsentLinkLight = () => <button type="button" className="btn btn-ink" onClick={() => dispatchEvent(new Event("open-consent"))}>Open cookie choices</button>;
