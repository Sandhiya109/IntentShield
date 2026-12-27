export function AuroraBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div
        className="absolute -left-32 -top-32 h-[380px] w-[520px] rounded-full opacity-45 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(212, 201, 244, 0.7) 0%, rgba(212, 201, 244, 0) 70%)',
        }}
      />
      <div
        className="absolute -right-24 -top-24 h-[340px] w-[420px] rounded-full opacity-35 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(196, 232, 217, 0.65) 0%, rgba(196, 232, 217, 0) 70%)',
        }}
      />
    </div>
  )
}
