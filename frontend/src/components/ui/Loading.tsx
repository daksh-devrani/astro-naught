"use client";

import { motion } from "framer-motion";
import { OsWindow } from "@/components/os/OsWindow";

export function LoadingSpinner({
  message = "COMPUTING EPHEMERIS...",
}: {
  message?: string;
}) {
  return (
    <div className="flex items-center justify-center p-6 sm:p-10 w-full">
      <OsWindow
        title="ASTRO-KERNEL.EXE"
        badge="BUSY"
        variant="white"
        stacked
        className="w-full max-w-md"
      >
        <div className="flex flex-col items-center justify-center py-4 space-y-5">
          <div className="relative h-14 w-14 flex items-center justify-center">
            <motion.div
              className="absolute inset-0 border-[2px] border-[#003F91]"
              animate={{ rotate: 360 }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }}
            />
            <motion.div
              className="absolute inset-2 border-[2px] border-[#0D1117] bg-[#E8EFFA]"
              animate={{ rotate: -360 }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}
            />
            <div className="w-2.5 h-2.5 bg-[#003F91]" />
          </div>

          <div className="w-full space-y-2 text-center">
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#003F91]">
              {message}
            </p>
            <div className="w-full h-3 border-[1.5px] border-[#0D1117] bg-[#F5F6F8] overflow-hidden p-0.5">
              <motion.div
                className="h-full bg-[#003F91]"
                animate={{ x: ["-40%", "100%"] }}
                transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
                style={{ width: "45%" }}
              />
            </div>
          </div>
        </div>
      </OsWindow>
    </div>
  );
}

export default LoadingSpinner;
