interface CheckDrawProps {
    done: boolean;
    className?: string;
  }
  
  export function CheckDraw({ done, className = 'h-5 w-5' }: CheckDrawProps) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
        data-done={done}
      >
        <path className="lq-check-path" pathLength={1} d="M20 6 9 17l-5-5" />
      </svg>
    );
  }