/**
 * Screen composition only.
 *
 * Every number on this page comes from the engine through useSimulation; this
 * file decides where things sit, never what they mean.
 */
import { useState } from "react";
import { CommandBar } from "@/components/CommandBar";
import { Disclaimer } from "@/components/Disclaimer";
import { EcgTrace } from "@/components/EcgTrace";
import { Header } from "@/components/Header";
import { HistoryPanel } from "@/components/HistoryPanel";
import { LayerSwitch } from "@/components/LayerSwitch";
import { QuickCommands } from "@/components/QuickCommands";
import { StageToolbar } from "@/components/StageToolbar";
import { Timeline } from "@/components/Timeline";
import { VitalsStrip } from "@/components/VitalsStrip";
import { BodyStage } from "@/components/three/BodyStage";
import { useBackendStatus } from "@/hooks/useBackendStatus";
import { useSimulation } from "@/hooks/useSimulation";
import { overallStrain } from "@/simulation/vitalMeta";
import type { ViewLayer } from "@/types/body";

export function SimulatorPage() {
  const simulation = useSimulation();
  const { mode, interpreter } = useBackendStatus();
  const [draft, setDraft] = useState("");
  const [layer, setLayer] = useState<ViewLayer>("EXTERIOR");
  const [autoRotate, setAutoRotate] = useState(true);
  const [recenterToken, setRecenterToken] = useState(0);

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-ink">
      <Header mode={mode} interpreter={interpreter} strain={overallStrain(simulation.state)} />

      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <section className="flex min-h-0 flex-1 flex-col">
          <div className="relative min-h-[34vh] flex-1">
            <BodyStage
              state={simulation.state}
              layer={layer}
              autoRotate={autoRotate}
              recenterToken={recenterToken}
            />

            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3 sm:p-4">
              <div className="pointer-events-auto">
                <LayerSwitch layer={layer} onChange={setLayer} />
              </div>
              <div className="pointer-events-auto">
                <StageToolbar
                  autoRotate={autoRotate}
                  onToggleRotate={() => setAutoRotate((current) => !current)}
                  onRecenter={() => setRecenterToken((token) => token + 1)}
                />
              </div>
            </div>

            <p className="pointer-events-none absolute bottom-3 left-4 font-mono text-[10px] text-dim">
              glisser : orbite · molette : zoom · clic droit : déplacer
            </p>
          </div>

          <div className="border-t border-line px-4 pt-1 sm:px-6">
            <div className="flex items-center justify-between font-cond text-[9px] uppercase tracking-[0.22em] text-dim">
              <span>Tracé simulé</span>
              <span className="font-mono">
                {Math.round(simulation.state.heartRate)} bpm · {Math.round(simulation.state.respiratoryRate)}/min
              </span>
            </div>
            <EcgTrace
              heartRate={simulation.state.heartRate}
              energy={simulation.state.energy}
              height={48}
            />
          </div>

          <VitalsStrip state={simulation.state} />
        </section>

        <aside className="hidden w-[320px] shrink-0 flex-col border-l border-line lg:flex">
          <HistoryPanel
            entries={simulation.history}
            onReset={simulation.reset}
            onSeek={simulation.seek}
          />
          <div className="border-t border-line p-4">
            <Disclaimer />
          </div>
        </aside>
      </main>

      <footer className="shrink-0 space-y-3 border-t border-line bg-panel/50 px-4 py-3 sm:px-6">
        <Timeline
          totalHours={simulation.totalHours}
          cursorHours={simulation.cursorHours}
          playing={simulation.playing}
          speed={simulation.speed}
          actions={simulation.actions}
          onSeek={simulation.seek}
          onTogglePlay={() => simulation.setPlaying(!simulation.playing)}
          onSpeed={simulation.setSpeed}
          onRewind={() => simulation.seek(0)}
        />

        <CommandBar
          status={simulation.status}
          message={simulation.message}
          explanation={simulation.lastCommand?.explanation ?? null}
          source={simulation.lastCommand?.source ?? null}
          value={draft}
          onChange={setDraft}
          onSubmit={simulation.submitInstruction}
        />

        <QuickCommands
          onRun={(instruction) => simulation.submitInstruction(instruction)}
          onFill={setDraft}
          disabled={simulation.status === "interpreting"}
        />

        <details className="rounded-lg border border-line lg:hidden">
          <summary className="cursor-pointer px-3 py-2 font-cond text-[11px] uppercase tracking-[0.2em] text-muted">
            Journal ({simulation.history.length})
          </summary>
          <div className="max-h-64 border-t border-line">
            <HistoryPanel
              entries={simulation.history}
              onReset={simulation.reset}
              onSeek={simulation.seek}
            />
          </div>
        </details>

        <Disclaimer className="lg:hidden" />
      </footer>
    </div>
  );
}
