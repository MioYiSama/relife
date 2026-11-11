import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { Button } from "./primitives/Button";

export function RecoveryError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  const home = () => {
    void router.navigate({ to: "/", replace: true }).then(() => reset());
  };
  return (
    <main className="bg-paper text-ink flex min-h-dvh items-center justify-center p-6">
      <div className="flex w-full max-w-sm flex-col gap-6 text-center">
        <h1 className="text-xl font-semibold">这一页出了点问题。</h1>
        <div className="flex flex-col gap-3">
          <Button variant="primary" onClick={home}>
            回到首页
          </Button>
          <Button
            onClick={async () => {
              // Recovery is eager at the root; load the game only when abandoning it.
              const { useGame } = await import("@/store/game");
              useGame.getState().abandon();
              home();
            }}
          >
            放弃这一局
          </Button>
        </div>
      </div>
    </main>
  );
}
