import { Box, type BoxProps } from '@mui/material';

interface LazyImageProps extends Omit<BoxProps<'img'>, 'component'> {
  src: string;
  alt: string;
}

export function LazyImage({ src, alt, sx, ...props }: LazyImageProps) {
  return (
    <Box
      component="img"
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      sx={{ maxWidth: '100%', height: 'auto', ...sx }}
      {...props}
    />
  );
}
