import { Helmet } from 'react-helmet-async';
import { appConfig } from '@/config/app';

interface SeoProps {
  title?: string;
  description?: string;
  canonical?: string;
  image?: string;
  type?: string;
}

export function Seo({ title, description, canonical, image, type = 'website' }: SeoProps) {
  const pageTitle = title ? `${title} | ${appConfig.name}` : `${appConfig.name} - ${appConfig.tagline}`;
  const desc = description ?? appConfig.tagline;
  const url = canonical ?? appConfig.publicSiteUrl;
  const ogImage = image ?? `${appConfig.publicSiteUrl}/favicon.svg`;

  return (
    <Helmet>
      <title>{pageTitle}</title>
      <meta name="description" content={desc} />
      <link rel="canonical" href={url} />
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={desc} />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={ogImage} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={desc} />
    </Helmet>
  );
}
