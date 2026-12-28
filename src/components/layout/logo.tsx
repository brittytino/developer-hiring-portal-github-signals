import Image from "next/image";
import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 text-lg font-semibold tracking-tight">
      <Image src="/logo.png" alt="" width={26} height={26} className="h-[26px] w-[26px] object-contain" />
      Crew
    </Link>
  );
}
