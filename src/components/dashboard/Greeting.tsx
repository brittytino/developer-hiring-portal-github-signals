"use client";
import { useEffect, useState } from "react";

export function Greeting({ name }: { name: string }) {
  const [greeting, setGreeting] = useState("evening");

  useEffect(() => {
    const currentHour = new Date().getHours();
    if (currentHour < 12) setGreeting("morning");
    else if (currentHour < 17) setGreeting("afternoon");
    else setGreeting("evening");
  }, []);

  return (
    <>Good {greeting}, {name}! 👋</>
  );
}
