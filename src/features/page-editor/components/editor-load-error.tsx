import { Button } from "@/components/ui/button";

export function EditorLoadError({ message, onBack }: { message: string; onBack: () => void }) {
  return (
    <div className="sc-loading [display:grid] [height:100vh] [width:100vw] [place-items:center] bg-canvas [font-size:13px] text-ink-muted [transition:background-color_140ms_ease,_color_140ms_ease,_border-color_140ms_ease] motion-reduce:[transition:none] dark:[color:#a7aeb8] dark:[background:#15181c]">
      <div className="sc-editor-load-error [display:flex] [flex-direction:column] [align-items:center] [gap:8px] [&>i]:[font-size:28px] [&>span]:[margin-bottom:8px]">
        <i className="ph ph-warning-circle" />
        <strong>Couldn’t open this page</strong>
        <span>{message}</span>
        <Button variant="outline" onClick={onBack}>
          Back to pages
        </Button>
      </div>
    </div>
  );
}
