import type { JSX } from "preact";
import { ImageOffIcon } from "../Icons";
import type { SlideContent as SlideContentType } from "../store";

type SlideContentProps = {
	content: SlideContentType;
};

export const SlideContent = ({ content }: SlideContentProps): JSX.Element => {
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
			return <div className="sinitsa-slide-text">{content.text}</div>;
		case "text":
			return <div className="sinitsa-slide-text">{content.text}</div>;
	}
};
