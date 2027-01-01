import React from 'react';

type ExternalLinkProps = {
  // A link inside a text has no class, as in the bio.
  className?: 'item-link' | 'link';
  href: string;
  kind: 'post' | 'app' | 'source' | 'reading' | 'profile' | 'text';
  children: React.ReactNode;
};

// Undefined for a URL without a host, such as mailto: or a relative path.
export const hostOf = (url: string): string | undefined => {
  try {
    return new URL(url).hostname.replace(/^www\./, '') || undefined;
  } catch (error) {
    return undefined;
  }
};

export const ExternalLink: React.FC<ExternalLinkProps> = ({
  className,
  href,
  kind,
  children,
}) => (
  <a
    className={className}
    href={href}
    data-kind={kind}
    data-host={hostOf(href)}
    target="_blank"
    rel="noopener noreferrer">
    {children}
  </a>
);
