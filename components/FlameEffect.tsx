"use client";

import Image from "next/image";

export default function FlameEffect() {
  return (
    <Image
      src="/nfc-facile-icon.svg"
      alt="NFC Facile"
      width={56}
      height={56}
      className="h-14 w-14 rounded-2xl"
      priority
    />
  );
}
