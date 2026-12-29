export default function BrandLogo({
  className = 'w-[96px] sm:w-[118px] h-auto',
  onDark = false,
}) {
  if (onDark) {
    return (
      <span className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#FAF7F0] px-2.5 py-1.5">
        <img
          src="/assets/logo/coxora-estate-logo.webp"
          alt="Coxora Estate"
          className={`block select-none object-contain ${className}`}
          style={{ aspectRatio: '1.025 / 1' }}
        />
      </span>
    );
  }

  return (
    <img
      src="/assets/logo/coxora-estate-logo.webp"
      alt="Coxora Estate"
      className={`block select-none object-contain mix-blend-multiply ${className}`}
      style={{ aspectRatio: '1.025 / 1' }}
    />
  );
}
