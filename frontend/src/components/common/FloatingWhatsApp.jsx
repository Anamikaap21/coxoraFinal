import { useState, useRef, useEffect } from 'react';
import { X, ArrowUpRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import WhatsAppIcon from './WhatsAppIcon';
import { OFFICIAL_CONTACTS } from '../../config/contact';

export default function FloatingWhatsApp() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div ref={ref} className="fixed bottom-5 right-5 z-40 flex flex-col items-end">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="mb-3 w-72 overflow-hidden rounded-2xl border border-[#B68A42]/40 bg-[#FFFCF5] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#EFE8DA] bg-charcoal px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <WhatsAppIcon className="h-5 w-5" color="#25D366" />
                <div>
                  <p className="font-serif text-sm font-semibold leading-tight text-gold-light">
                    Chat on WhatsApp
                  </p>
                  <p className="text-[10px] text-white/70">Coxora Estate Advisory</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close WhatsApp menu"
                className="rounded-md p-1 text-white/70 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2 p-3">
              {OFFICIAL_CONTACTS.map((c) => (
                <a
                  key={c.id}
                  href={c.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between rounded-xl border border-[#E6DAC4] bg-white px-3.5 py-3 transition hover:border-[#25D366] hover:bg-[#25D366]/5"
                >
                  <div className="flex items-center gap-2.5">
                    <WhatsAppIcon className="h-5 w-5 shrink-0" color="#25D366" />
                    <div>
                      <p className="text-xs font-semibold text-charcoal">{c.display}</p>
                      <p className="text-[10px] text-mutedbrown">{c.label}</p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-mutedbrown" />
                </a>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Open WhatsApp contact options"
        className="flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105 hover:bg-[#20BD5A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2"
      >
        {open ? <X className="h-6 w-6" /> : <WhatsAppIcon className="h-7 w-7" color="#FFFFFF" />}
      </button>
    </div>
  );
}
