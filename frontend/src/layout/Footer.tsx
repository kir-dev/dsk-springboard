import { cn } from 'cn';
import { Heart } from 'lucide-react';

const ICONS = {
  facebook: 'M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z',
  instagram:
    'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zM16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37zM17.5 6.5h.01',
  mail: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 7l-10 6L2 7',
  github:
    'M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4M9 18c-4.51 2-5-2-7-2',
};

interface Contact {
  icon: keyof typeof ICONS;
  label: string;
  url: string;
}

/** Sample addresses, they have to be replaced with the real ones of the club. */
const CLUB_CONTACTS: Contact[] = [
  { icon: 'facebook', label: 'Diák Sport Kör Facebook', url: 'https://example.com/dsk-facebook' },
  { icon: 'instagram', label: 'Diák Sport Kör Instagram', url: 'https://example.com/dsk-instagram' },
  { icon: 'mail', label: 'E-mail a Diák Sport Körnek', url: 'mailto:dsk@example.com' },
];

const KIR_DEV_CONTACTS: Contact[] = [
  { icon: 'github', label: 'Kir-Dev GitHub', url: 'https://github.com/kir-dev' },
  { icon: 'facebook', label: 'Kir-Dev Facebook', url: 'https://facebook.com/kirdevteam' },
];

export function Footer() {
  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto grid max-w-7xl items-center gap-4 px-4 py-4 text-sm sm:px-6 lg:grid-cols-[1fr_auto_1fr]">
        <Contacts
          title="A Diák Sport Kör elérhetőségei"
          contacts={CLUB_CONTACTS}
          className="justify-center gap-2 lg:-ml-1.5 lg:justify-start"
          linkStyle="p-1.5 hover:bg-white/10 focus-visible:ring-white [&_svg]:size-5"
        />
        <div className="text-foreground mx-auto flex w-fit items-center gap-3 rounded-lg bg-white px-4 py-1.5">
          <a
            href="https://kir-dev.sch.bme.hu/"
            target="_blank"
            rel="noreferrer"
            lang="en"
            aria-label="Made with love by Kir-Dev"
            className="focus-visible:ring-ring flex items-center gap-1 rounded-sm outline-none focus-visible:ring-2"
          >
            Made with <Heart className="size-3.5" aria-hidden /> by <strong>Kir-Dev</strong>
          </a>
          <Contacts
            title="A Kir-Dev elérhetőségei"
            contacts={KIR_DEV_CONTACTS}
            className="gap-0.5 border-l pl-2"
            linkStyle="hover:bg-accent focus-visible:ring-ring p-1.5 [&_svg]:size-4"
          />
        </div>
        <p className="text-center lg:text-right">© {new Date().getFullYear()} Diák Sport Kör</p>
      </div>
    </footer>
  );
}

interface ContactsProps {
  title: string;
  contacts: Contact[];
  className: string;
  linkStyle: string;
}

function Contacts({ title, contacts, className, linkStyle }: ContactsProps) {
  return (
    <ul aria-label={title} className={cn('flex', className)}>
      {contacts.map(({ icon, label, url }) => (
        <li key={label}>
          <a
            href={url}
            target={url.startsWith('mailto:') ? undefined : '_blank'}
            rel="noreferrer"
            title={label}
            aria-label={label}
            className={cn('block rounded-md outline-none focus-visible:ring-2', linkStyle)}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d={ICONS[icon]} />
            </svg>
          </a>
        </li>
      ))}
    </ul>
  );
}
