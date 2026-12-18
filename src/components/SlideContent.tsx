import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { ImageOffIcon } from "../Icons";
import type { SlideContent as SlideContentType } from "../store";

type SlideContentProps = {
	content: SlideContentType;
};

export const SlideContent = ({ content }: SlideContentProps): JSX.Element => {
	const richRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (content.kind !== "rich") {
			return;
		}
		const el = richRef.current;
		if (!el) {
			return;
		}
		el.innerHTML = "";
		try {
			content.render(el);
		} catch {
			el.textContent = content.text;
		}
	}, [content]);

	switch (content.kind) {
		case "image":
			return (
				<img
					src={content.src}
					alt={content.alt}
					className="sinitsa-slide-image"
				/>
			);
		case "missing-image":
			return (
				<div
					className="sinitsa-slide-missing-image"
					title={content.path}
				>
					<ImageOffIcon />
					<span>Image not found</span>
				</div>
			);
		case "rich":
			return (
				<div key="rich" ref={richRef} className="sinitsa-slide-text">
					{content.text}
				</div>
			);
		case "text":
			return (
				<div key="text" className="sinitsa-slide-text">
					{content.text}
				</div>
			);
	}
};
