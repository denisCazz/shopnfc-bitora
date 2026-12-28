import GuideFigure from "@/components/guides/GuideFigure";
import GuideTable from "@/components/guides/GuideTable";
import GuideText from "@/components/guides/GuideText";
import type { GuideBlock } from "@/lib/guides";

export default function GuideBlocks({ blocks }: { blocks: GuideBlock[] }) {
  return blocks.map((block, i) => {
    switch (block.type) {
      case "p":
        return (
          <p key={i} className="mt-4">
            <GuideText text={block.text} />
          </p>
        );
      case "list":
        return (
          <ul key={i} className="mt-4 list-disc space-y-2.5 pl-5 marker:text-accent">
            {block.items.map((item) => (
              <li key={item} className="pl-1"><GuideText text={item} /></li>
            ))}
          </ul>
        );
      case "steps":
        return (
          <ol key={i} className="mt-4 list-decimal space-y-2.5 pl-6 marker:font-bold marker:text-foreground">
            {block.items.map((item) => (
              <li key={item} className="pl-1.5"><GuideText text={item} /></li>
            ))}
          </ol>
        );
      case "table":
        return <GuideTable key={i} caption={block.caption} head={block.head} rows={block.rows} />;
      case "figure":
        return <GuideFigure key={i} figure={block.figure} caption={block.caption} />;
    }
  });
}
