import { GameProvider } from "./context/GameContext";
import { StatsBar } from "./components/stats/StatsBar";
import { AlfajorButton } from "./components/alfajor/AlfajorButton";
import { SellPanel } from "./components/sell/SellPanel";
import { GeneratorList } from "./components/generators/GeneratorList";
import { UpgradePanel } from "./components/upgrades/UpgradePanel";
import { DebugPanel } from "./components/debug/DebugPanel";

export default function App() {
  return (
    <GameProvider>
      <div className="min-h-screen bg-amber-50 flex flex-col items-center">
        <StatsBar />
        <AlfajorButton />
        <SellPanel />
        <GeneratorList />
        <UpgradePanel />
      </div>
      <DebugPanel />
    </GameProvider>
  );
}
