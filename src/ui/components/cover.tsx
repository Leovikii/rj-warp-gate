import { useEffect, useRef, useState } from 'preact/hooks';

export function Cover({ src, alt }: { src?: string | null; alt: string }) {
  return <div class="rwg-cover">{src && <CoverImage key={src} src={src} alt={alt} />}</div>;
}

function CoverImage({ src, alt }: { src: string; alt: string }) {
  const image = useRef<HTMLImageElement>(null);
  const [pending, setPending] = useState(true);
  const finish = () => setPending(false);
  useEffect(() => {
    if (image.current?.complete) finish();
  }, []);
  return (
    <>
      <img ref={image} src={src} alt={alt} loading="lazy" decoding="async" onLoad={finish} onError={finish} />
      {pending && <span class="rwg-skeleton rwg-cover__placeholder" />}
    </>
  );
}
