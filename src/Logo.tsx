/** PMD mark: three bars, one per module (money, meals, day). */
export default function Logo({ size = 32 }: { size?: number }) {
    return (
        <svg className="logo-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="9" />
            <rect x="8" y="16" width="4" height="8" rx="2" />
            <rect x="14" y="8" width="4" height="16" rx="2" />
            <rect x="20" y="12" width="4" height="12" rx="2" />
        </svg>
    );
}
