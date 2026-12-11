export default function Card({ children, hoverLift = false, className = '', ...props }) {
  return (
    <div
      className={`jm-glass-card rounded-2xl ${
        hoverLift
          ? 'transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_22px_48px_-16px_rgba(79,70,229,0.24)] dark:hover:border-indigo-800/80'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
