export default function SectionTitle({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<div className="mb-4">
			<p className="font-display text-2xl text-foreground">{children}</p>
		</div>
	);
}
