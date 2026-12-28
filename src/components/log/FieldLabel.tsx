/** Names a field by its `htmlFor`; without one it is a plain heading. */
export default function FieldLabel({
	children,
	htmlFor,
	required,
}: {
	children: React.ReactNode;
	htmlFor?: string;
	required?: boolean;
}) {
	const Tag = htmlFor ? "label" : "span";
	return (
		<Tag className="eyebrow" htmlFor={htmlFor}>
			{children}
			{required && (
				<span className="ml-1.5 font-sans text-[10px] normal-case tracking-normal text-destructive">
					required
				</span>
			)}
		</Tag>
	);
}
