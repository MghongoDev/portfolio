"use client";

import { useEffect, useState } from "react";

export default function CopyrightYear() {
  const [year, setYear] = useState<string | null>(null);

  useEffect(() => {
    // Read the clock after mount: a render-time read would be frozen at build time.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setYear(String(new Date().getFullYear()));
  }, []);

  return <span className="inline-block w-[4ch]">{year ?? ""}</span>;
}