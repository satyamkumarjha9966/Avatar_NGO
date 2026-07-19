import {
  Box, Button, Card, CardContent, Container, Grid2 as Grid, Skeleton, Typography, Alert, Avatar, LinearProgress,
} from '@mui/material';
import FavoriteIcon from '@mui/icons-material/Favorite';
import GroupsIcon from '@mui/icons-material/Groups';
import VolunteerActivismIcon from '@mui/icons-material/VolunteerActivism';
import EventIcon from '@mui/icons-material/Event';
import FormatQuoteIcon from '@mui/icons-material/FormatQuote';
import EmailIcon from '@mui/icons-material/Email';
import PhoneIcon from '@mui/icons-material/Phone';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router-dom';
import { fetchHomeData, getLocalized } from '@/services/public';
import { formatAmount } from '@/services/campaigns';
import { Seo } from '@/components/Seo';
import { LazyImage } from '@/components/LazyImage';
import { NewsletterSignup } from '@/components/NewsletterSignup';
import { CtaSection } from '@/components/CtaSection';
import { appConfig } from '@/config/app';

export function HomePage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;

  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-home', lang],
    queryFn: () => fetchHomeData(lang),
  });

  const settings = data?.settings;
  const orgName = settings ? getLocalized(settings.name, lang) : appConfig.name;
  const tagline = settings ? getLocalized(settings.tagline, lang) : t('app.tagline');
  const primaryColor = settings?.primaryColor ?? '#1565C0';

  return (
    <>
      <Seo title={orgName} description={tagline} canonical={appConfig.publicSiteUrl} />
      {/* Hero */}
      <Box component="section" aria-label="Hero" sx={{ background: `linear-gradient(135deg, ${primaryColor} 0%, #003C8F 100%)`, color: 'white', py: { xs: 8, md: 12 } }}>
        <Container maxWidth="lg">
          <Typography variant="h2" component="h1" gutterBottom sx={{ fontWeight: 700 }}>{tagline}</Typography>
          <Typography variant="h6" sx={{ mb: 4, opacity: 0.9, maxWidth: 640 }}>{t('home.heroSubtitle')}</Typography>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <Button component={RouterLink} to="/donate" variant="contained" color="secondary" size="large">{t('home.donateNow')}</Button>
            <Button component={RouterLink} to="/become-a-member" variant="outlined" size="large" sx={{ color: 'white', borderColor: 'white' }}>{t('home.becomeMember')}</Button>
            <Button component={RouterLink} to="/volunteer" variant="outlined" size="large" sx={{ color: 'white', borderColor: 'white' }}>{t('home.volunteerWithUs')}</Button>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: 6 }}>
        {isLoading && <Skeleton variant="rectangular" height={400} aria-label="Loading content" />}
        {isError && <Alert severity="warning" sx={{ mb: 3 }}>{t('common.error')}</Alert>}

        {data && (
          <>
            {/* Mission */}
            <Box component="section" aria-labelledby="mission-heading" sx={{ mb: 6, textAlign: 'center' }}>
              <Typography id="mission-heading" variant="h4" component="h2" gutterBottom>Our Mission</Typography>
              <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 720, mx: 'auto' }}>{data.missionStatement}</Typography>
              <Button component={RouterLink} to="/mission" sx={{ mt: 2 }}>{t('common.learnMore')}</Button>
            </Box>

            {/* Impact stats */}
            <Box component="section" aria-labelledby="impact-heading" sx={{ mb: 6 }}>
              <Typography id="impact-heading" variant="h4" component="h2" gutterBottom sx={{ mb: 3 }}>{t('home.impactTitle')}</Typography>
              <Grid container spacing={3}>
                {data.impactStats.map((stat, idx) => (
                  <Grid key={stat.label} size={{ xs: 6, sm: 3 }}>
                    <Card elevation={0} sx={{ textAlign: 'center', p: 2, border: '1px solid', borderColor: 'divider' }}>
                      <CardContent>
                        <Box sx={{ mb: 1 }}>
                          {idx === 0 && <FavoriteIcon fontSize="large" color="primary" aria-hidden />}
                          {idx === 1 && <GroupsIcon fontSize="large" color="secondary" aria-hidden />}
                          {idx === 2 && <VolunteerActivismIcon fontSize="large" color="success" aria-hidden />}
                          {idx === 3 && <EventIcon fontSize="large" color="info" aria-hidden />}
                        </Box>
                        <Typography variant="h4" color="primary" fontWeight={700}>{stat.value}</Typography>
                        <Typography color="text.secondary">{stat.label}</Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
              <Box sx={{ textAlign: 'center', mt: 2 }}>
                <Button component={RouterLink} to="/impact">{t('common.viewAll')} Impact</Button>
              </Box>
            </Box>

            {/* Featured programs */}
            <Box component="section" aria-labelledby="programs-heading" sx={{ mb: 6 }}>
              <Typography id="programs-heading" variant="h4" component="h2" gutterBottom sx={{ mb: 3 }}>{t('home.programsTitle')}</Typography>
              <Grid container spacing={3}>
                {data.featuredPrograms.map((program) => (
                  <Grid key={program.slug ?? program.title} size={{ xs: 12, md: 4 }}>
                    <Card elevation={0} sx={{ height: '100%', border: '1px solid', borderColor: 'divider' }}>
                      <CardContent>
                        <Typography variant="h6" gutterBottom>{program.title}</Typography>
                        <Typography color="text.secondary" paragraph>{program.description}</Typography>
                        <Button component={RouterLink} to={program.slug ? `/programs/${program.slug}` : '/programs'} size="small">{t('common.learnMore')}</Button>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Box>

            {/* Active campaigns */}
            {data.activeCampaigns.length > 0 && (
              <Box component="section" aria-labelledby="campaigns-heading" sx={{ mb: 6 }}>
                <Typography id="campaigns-heading" variant="h4" component="h2" gutterBottom sx={{ mb: 3 }}>{t('home.campaignsTitle')}</Typography>
                <Grid container spacing={3}>
                  {data.activeCampaigns.map((c) => (
                    <Grid key={c.id} size={{ xs: 12, md: 4 }}>
                      <Card>
                        <CardContent>
                          <Typography variant="h6" gutterBottom>{c.title}</Typography>
                          <LinearProgress variant="determinate" value={c.progressPercent} sx={{ mb: 1, height: 8, borderRadius: 4 }} aria-label={`${c.progressPercent}% funded`} />
                          <Typography variant="body2">{formatAmount(c.raised)} of {formatAmount(c.target)}</Typography>
                          <Button component={RouterLink} to={`/campaigns/${c.slug}`} size="small" sx={{ mt: 1 }}>Support Campaign</Button>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              </Box>
            )}

            {/* Upcoming events */}
            {data.upcomingEvents.length > 0 && (
              <Box component="section" aria-labelledby="events-heading" sx={{ mb: 6 }}>
                <Typography id="events-heading" variant="h4" component="h2" gutterBottom sx={{ mb: 3 }}>{t('home.eventsTitle')}</Typography>
                <Grid container spacing={2}>
                  {data.upcomingEvents.map((event) => (
                    <Grid key={event.id} size={{ xs: 12, sm: 6 }}>
                      <Card component={RouterLink} to={`/events/${event.slug}`} sx={{ textDecoration: 'none' }}>
                        <CardContent>
                          <Typography variant="subtitle1" fontWeight={600}>{event.title}</Typography>
                          <Typography variant="body2" color="text.secondary">{new Date(event.date).toLocaleDateString()}{event.location ? ` · ${event.location}` : ''}</Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
                <Button component={RouterLink} to="/events" sx={{ mt: 2 }}>{t('common.viewAll')}</Button>
              </Box>
            )}

            {/* CTAs */}
            <CtaSection title="Make a Difference Today" description="Your donation directly funds education, healthcare, and community programs." primaryLabel={t('home.donateNow')} primaryTo="/donate" />
            <Grid container spacing={3} sx={{ mb: 6 }}>
              <Grid size={{ xs: 12, md: 6 }}>
                <CtaSection title="Join as a Member" description="Become part of our community and receive exclusive updates and event access." primaryLabel={t('home.becomeMember')} primaryTo="/become-a-member" color="secondary.main" />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <CtaSection title="Volunteer With Us" description="Share your time and skills to create lasting change in communities." primaryLabel={t('home.volunteerWithUs')} primaryTo="/volunteer" color="success.main" />
              </Grid>
            </Grid>

            {/* Success stories */}
            {data.successStories.length > 0 && (
              <Box component="section" aria-labelledby="stories-heading" sx={{ mb: 6 }}>
                <Typography id="stories-heading" variant="h4" component="h2" gutterBottom sx={{ mb: 3 }}>{t('home.storiesTitle')}</Typography>
                <Grid container spacing={3}>
                  {data.successStories.map((story) => (
                    <Grid key={story.id} size={{ xs: 12, md: 4 }}>
                      <Card component={RouterLink} to={`/success-stories/${story.slug}`} sx={{ textDecoration: 'none', height: '100%' }}>
                        <CardContent>
                          <Typography variant="h6">{getLocalized(story.title, lang)}</Typography>
                          <Typography color="text.secondary">{getLocalized(story.excerpt, lang)}</Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              </Box>
            )}

            {/* Partners */}
            {data.partners.length > 0 && (
              <Box component="section" aria-labelledby="partners-heading" sx={{ mb: 6 }}>
                <Typography id="partners-heading" variant="h4" component="h2" gutterBottom sx={{ mb: 3 }}>Our Partners</Typography>
                <Grid container spacing={2}>
                  {data.partners.slice(0, 4).map((p) => (
                    <Grid key={p.id} size={{ xs: 6, md: 3 }}>
                      <Card sx={{ textAlign: 'center', p: 2 }}>
                        <Typography fontWeight={600}>{getLocalized(p.name, lang)}</Typography>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
                <Button component={RouterLink} to="/partner-with-us" sx={{ mt: 2 }}>{t('common.learnMore')}</Button>
              </Box>
            )}

            {/* Testimonials */}
            {data.testimonials.length > 0 && (
              <Box component="section" aria-labelledby="testimonials-heading" sx={{ mb: 6 }}>
                <Typography id="testimonials-heading" variant="h4" component="h2" gutterBottom sx={{ mb: 3 }}>Testimonials</Typography>
                <Grid container spacing={3}>
                  {data.testimonials.slice(0, 3).map((item) => (
                    <Grid key={item.id} size={{ xs: 12, md: 4 }}>
                      <Card sx={{ height: '100%' }}>
                        <CardContent>
                          <FormatQuoteIcon color="primary" sx={{ mb: 1 }} aria-hidden />
                          <Typography paragraph>&ldquo;{getLocalized(item.content, lang)}&rdquo;</Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Avatar sx={{ width: 32, height: 32 }} aria-hidden>{getLocalized(item.name, lang)[0]}</Avatar>
                            <Typography variant="subtitle2">{getLocalized(item.name, lang)}</Typography>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              </Box>
            )}

            {/* Gallery preview */}
            {data.galleryPreview.length > 0 && (
              <Box component="section" aria-labelledby="gallery-heading" sx={{ mb: 6 }}>
                <Typography id="gallery-heading" variant="h4" component="h2" gutterBottom sx={{ mb: 3 }}>Gallery</Typography>
                <Grid container spacing={1}>
                  {data.galleryPreview.map((img, idx) => (
                    <Grid key={idx} size={{ xs: 6, sm: 4, md: 2 }}>
                      <LazyImage src={img.url} alt={img.caption ? getLocalized(img.caption, lang) : 'Gallery image'} sx={{ width: '100%', borderRadius: 1, aspectRatio: '4/3', objectFit: 'cover' }} />
                    </Grid>
                  ))}
                </Grid>
                <Button component={RouterLink} to="/gallery" sx={{ mt: 2 }}>{t('common.viewAll')}</Button>
              </Box>
            )}

            {/* Latest news */}
            {data.latestNews.length > 0 && (
              <Box component="section" aria-labelledby="news-heading" sx={{ mb: 6 }}>
                <Typography id="news-heading" variant="h4" component="h2" gutterBottom sx={{ mb: 3 }}>{t('home.newsTitle')}</Typography>
                <Grid container spacing={3}>
                  {data.latestNews.map((news) => (
                    <Grid key={news.id} size={{ xs: 12, sm: 6, md: 3 }}>
                      <Card component={RouterLink} to={`/news/${news.slug}`} sx={{ textDecoration: 'none', height: '100%' }}>
                        <CardContent>
                          <Typography variant="subtitle1">{getLocalized(news.title, lang)}</Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
                <Button component={RouterLink} to="/news" sx={{ mt: 2 }}>{t('common.viewAll')}</Button>
              </Box>
            )}

            {/* Newsletter + Contact */}
            <Grid container spacing={4} component="section" aria-labelledby="contact-heading">
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography id="contact-heading" variant="h5" gutterBottom>Newsletter</Typography>
                <Typography color="text.secondary" paragraph>Stay updated on our programs, events, and impact stories.</Typography>
                <NewsletterSignup />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography variant="h5" gutterBottom>{t('home.contactTitle')}</Typography>
                {settings && (
                  <Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}><EmailIcon fontSize="small" aria-hidden /><Typography>{settings.email}</Typography></Box>
                    {settings.phone && <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}><PhoneIcon fontSize="small" aria-hidden /><Typography>{settings.phone}</Typography></Box>}
                    <Typography color="text.secondary">{getLocalized(settings.address, lang)}</Typography>
                    <Button component={RouterLink} to="/contact" sx={{ mt: 2 }}>Contact Us</Button>
                  </Box>
                )}
              </Grid>
            </Grid>
          </>
        )}
      </Container>
    </>
  );
}
