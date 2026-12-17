const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=85";

export default function SafeImage({ src, alt, fallback = FALLBACK_IMAGE, ...props }) {
  return (
    <img
      {...props}
      src={src || fallback}
      alt={alt}
      onError={(event) => {
        event.currentTarget.onerror = null;
        event.currentTarget.src = fallback;
      }}
    />
  );
}
