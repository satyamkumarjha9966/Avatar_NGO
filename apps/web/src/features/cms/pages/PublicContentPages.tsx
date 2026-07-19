import { Box, Container, Typography, Card, CardContent, Grid2 as Grid, Chip } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Link as RouterLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Seo } from '@/components/Seo';
import { PageHeader, PageLoader } from '@/components/CmsContent';
import { LazyImage } from '@/components/LazyImage';
import { fetchBlogs, fetchNews, getLocalized } from '@/services/public';

export function BlogListPage() {
  const { i18n } = useTranslation();
  const { data, isLoading } = useQuery({ queryKey: ['public-blogs'], queryFn: fetchBlogs });

  if (isLoading) return <PageLoader />;

  return (
    <>
      <Seo title="Blog" canonical={`${import.meta.env.VITE_PUBLIC_SITE_URL}/blog`} />
      <PageHeader title="Blog" subtitle="Stories and insights from our work" />
      <Container maxWidth="lg" sx={{ py: 4, pb: 8 }}>
        <Grid container spacing={3}>
          {data?.map((post) => (
            <Grid key={post.id} size={{ xs: 12, md: 6 }}>
              <Card component={RouterLink} to={`/blog/${post.slug}`} sx={{ textDecoration: 'none', height: '100%' }}>
                <CardContent>
                  <Typography variant="h6">{getLocalized(post.title, i18n.language)}</Typography>
                  <Typography color="text.secondary" sx={{ mt: 1 }}>{getLocalized(post.excerpt, i18n.language)}</Typography>
                  {post.tags?.map((tag) => <Chip key={tag} label={tag} size="small" sx={{ mt: 1, mr: 0.5 }} />)}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </>
  );
}

export function NewsListPage() {
  const { i18n } = useTranslation();
  const { data, isLoading } = useQuery({ queryKey: ['public-news'], queryFn: fetchNews });

  if (isLoading) return <PageLoader />;

  return (
    <>
      <Seo title="News" canonical={`${import.meta.env.VITE_PUBLIC_SITE_URL}/news`} />
      <PageHeader title="News" subtitle="Latest updates from Avataar" />
      <Container maxWidth="lg" sx={{ py: 4, pb: 8 }}>
        <Grid container spacing={3}>
          {data?.map((post) => (
            <Grid key={post.id} size={{ xs: 12, sm: 6, md: 4 }}>
              <Card component={RouterLink} to={`/news/${post.slug}`} sx={{ textDecoration: 'none', height: '100%' }}>
                <CardContent>
                  <Typography variant="h6">{getLocalized(post.title, i18n.language)}</Typography>
                  <Typography color="text.secondary" sx={{ mt: 1 }}>{getLocalized(post.excerpt, i18n.language)}</Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </>
  );
}

export function FaqPage() {
  const { i18n } = useTranslation();
  const { data, isLoading } = useQuery({ queryKey: ['public-faqs'], queryFn: async () => {
    const { fetchFaqs } = await import('@/services/public');
    return fetchFaqs();
  }});

  if (isLoading) return <PageLoader />;

  return (
    <>
      <Seo title="FAQs" canonical={`${import.meta.env.VITE_PUBLIC_SITE_URL}/faqs`} />
      <PageHeader title="Frequently Asked Questions" />
      <Container maxWidth="md" sx={{ py: 4, pb: 8 }}>
        {data?.map((faq) => (
          <Card key={faq.id} sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>{getLocalized(faq.question, i18n.language)}</Typography>
              <Typography color="text.secondary" dangerouslySetInnerHTML={{ __html: getLocalized(faq.answer, i18n.language) }} />
            </CardContent>
          </Card>
        ))}
      </Container>
    </>
  );
}

export function TeamPage() {
  const { i18n } = useTranslation();
  const { data, isLoading } = useQuery({ queryKey: ['public-team'], queryFn: async () => {
    const { fetchTeam } = await import('@/services/public');
    return fetchTeam();
  }});

  if (isLoading) return <PageLoader />;

  return (
    <>
      <Seo title="Our Team" canonical={`${import.meta.env.VITE_PUBLIC_SITE_URL}/team`} />
      <PageHeader title="Our Team" subtitle="Meet the people behind Avataar" />
      <Container maxWidth="lg" sx={{ py: 4, pb: 8 }}>
        <Grid container spacing={3}>
          {data?.map((member) => (
            <Grid key={member.id} size={{ xs: 12, sm: 6, md: 4 }}>
              <Card>
                <CardContent sx={{ textAlign: 'center' }}>
                  <Typography variant="h6">{getLocalized(member.name, i18n.language)}</Typography>
                  <Typography color="primary">{getLocalized(member.role, i18n.language)}</Typography>
                  <Chip label={member.memberType} size="small" sx={{ mt: 1 }} />
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </>
  );
}

export function GalleryPage() {
  const { i18n } = useTranslation();
  const { data, isLoading } = useQuery({ queryKey: ['public-galleries'], queryFn: async () => {
    const { fetchGalleries } = await import('@/services/public');
    return fetchGalleries();
  }});

  if (isLoading) return <PageLoader />;

  return (
    <>
      <Seo title="Gallery" canonical={`${import.meta.env.VITE_PUBLIC_SITE_URL}/gallery`} />
      <PageHeader title="Gallery" />
      <Container maxWidth="lg" sx={{ py: 4, pb: 8 }}>
        {data?.map((gallery) => (
          <Box key={gallery.id} sx={{ mb: 4 }}>
            <Typography variant="h5" gutterBottom>{getLocalized(gallery.title, i18n.language)}</Typography>
            <Grid container spacing={2}>
              {gallery.images.map((img, idx) => (
                <Grid key={idx} size={{ xs: 6, sm: 4, md: 3 }}>
                  <LazyImage src={img.url} alt={img.caption ? getLocalized(img.caption, i18n.language) : ''} sx={{ width: '100%', borderRadius: 1 }} />
                </Grid>
              ))}
            </Grid>
          </Box>
        ))}
      </Container>
    </>
  );
}


export function SuccessStoriesPage() {
  const { i18n } = useTranslation();
  const { data, isLoading } = useQuery({ queryKey: ['public-stories'], queryFn: async () => {
    const { fetchSuccessStories } = await import('@/services/public');
    return fetchSuccessStories();
  }});

  if (isLoading) return <PageLoader />;

  return (
    <>
      <Seo title="Success Stories" canonical={`${import.meta.env.VITE_PUBLIC_SITE_URL}/success-stories`} />
      <PageHeader title="Success Stories" subtitle="Real impact, real lives changed" />
      <Container maxWidth="lg" sx={{ py: 4, pb: 8 }}>
        <Grid container spacing={3}>
          {data?.map((story) => (
            <Grid key={story.id} size={{ xs: 12, md: 6 }}>
              <Card component={RouterLink} to={`/success-stories/${story.slug}`} sx={{ textDecoration: 'none', height: '100%' }}>
                <CardContent>
                  <Typography variant="h6">{getLocalized(story.title, i18n.language)}</Typography>
                  <Typography color="text.secondary">{getLocalized(story.excerpt, i18n.language)}</Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </>
  );
}
