import { Globe, Mail, Phone } from "lucide-react";
import { moyensDeContact } from "@/lib/contact";

/** Le champ « contact » libre, transformé en liens cliquables. */
export default function MoyensContact({ contact, className = "" }: { contact?: string; className?: string }) {
  const moyens = moyensDeContact(contact);
  if (moyens.length === 0) return null;
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`}>
      {moyens.map((m, i) => {
        const IconeMoyen = m.type === "tel" ? Phone : m.type === "email" ? Mail : m.type === "web" ? Globe : null;
        const contenu = (
          <>
            {IconeMoyen && <IconeMoyen className="h-3.5 w-3.5 flex-shrink-0" aria-hidden />}
            <span className="break-all">{m.libelle}</span>
          </>
        );
        return (
          <li key={`${m.libelle}-${i}`}>
            {m.href ? (
              <a
                href={m.href}
                {...(m.type === "web" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="inline-flex items-center gap-1.5 rounded-full border border-sable bg-creme px-3 py-1.5 text-sm font-semibold text-encre transition-colors hover:border-or hover:bg-or-pale"
              >
                {contenu}
              </a>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-creme-fonce px-3 py-1.5 text-sm text-encre-douce">
                {contenu}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
