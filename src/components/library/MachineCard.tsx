import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { Popover } from "radix-ui";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { MethodStamp } from "@/components/method/MethodMarks";
import { methodConfig } from "@/lib/brewMethods";
import { methodInkClass } from "@/lib/methodIdentity";
import { deleteMachineById } from "@/lib/data";
import { cn } from "@/lib/utils";
import type { Machines } from "@/types/MachineTypes";

const secondaryAction =
	"flex min-h-11 items-center gap-2 px-3 text-left font-sans text-sm text-ink-soft outline-none hover:bg-paper-sunken focus-visible:bg-paper-sunken";

export default function MachineCard({
	machine,
	artwork,
}: {
	machine: Machines;
	artwork: ReactNode;
}) {
	const [confirmDelete, setConfirmDelete] = useState(false);
	const cancelButton = useRef<HTMLButtonElement>(null);
	const name = machine.name || "Unnamed brewer";
	const model = [machine.brand, machine.model].filter(Boolean).join(" · ");

	useEffect(() => {
		if (confirmDelete) cancelButton.current?.focus();
	}, [confirmDelete]);

	return (
		<article className={cn("counter-brewer", methodInkClass(machine.method))}>
			<Link
				to={`/history?brewer=${machine.id}&view=timeline`}
				className="counter-brewer-link min-h-11 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-crema"
			>
				<div className="counter-brewer-art method-ink">{artwork}</div>
				<div className="counter-brewer-caption">
					<MethodStamp method={machine.method} size="sm" tilt label={false} />
					<div className="min-w-0">
						<p className="counter-brewer-name break-words font-display text-lg font-semibold leading-tight tracking-tight text-foreground">
							{name}
							<span className="sr-only"> brew history</span>
						</p>
						<p className="eyebrow mt-1 break-words">
							{model || methodConfig(machine.method).label}
						</p>
					</div>
				</div>
			</Link>
			<Popover.Root onOpenChange={(open) => !open && setConfirmDelete(false)}>
				<Popover.Trigger asChild>
					<button
						type="button"
						aria-label={`Actions for ${name}`}
						className="counter-brewer-actions flex size-11 shrink-0 items-center justify-center text-ink-soft transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-crema"
					>
						<Ellipsis className="size-4" aria-hidden />
					</button>
				</Popover.Trigger>
				<Popover.Portal>
					<Popover.Content
						align="end"
						sideOffset={6}
						collisionPadding={12}
						aria-label={`Actions for ${name}`}
						className="z-50 flex min-w-36 flex-col border border-line bg-paper-raised p-1 shadow-lift outline-none"
					>
						{confirmDelete ? (
							<>
								<p className="px-3 pt-2 font-sans text-sm text-foreground">
									Delete this brewer?
								</p>
								<div className="flex justify-end">
									<Popover.Close asChild>
										<button
											ref={cancelButton}
											type="button"
											className={secondaryAction}
										>
											Cancel
										</button>
									</Popover.Close>
									<Popover.Close asChild>
										<button
											type="button"
											onClick={() => deleteMachineById(machine.id)}
											className={cn(secondaryAction, "text-destructive")}
										>
											Delete
										</button>
									</Popover.Close>
								</div>
							</>
						) : (
							<>
								<Popover.Close asChild>
									<Link
										to={`/log/machine?id=${machine.id}`}
										className={secondaryAction}
									>
										<Pencil className="size-3.5" aria-hidden />
										Edit
									</Link>
								</Popover.Close>
								<button
									type="button"
									onClick={() => setConfirmDelete(true)}
									className={`${secondaryAction} hover:text-destructive focus-visible:text-destructive`}
								>
									<Trash2 className="size-3.5" aria-hidden />
									Delete
								</button>
							</>
						)}
					</Popover.Content>
				</Popover.Portal>
			</Popover.Root>
		</article>
	);
}
