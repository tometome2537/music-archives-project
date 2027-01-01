import licensesJson from "@/app/license/licenses.json";
import { GlassCard } from "@/components/liquid-glass";
import Navbar from "@/components/Navbar/Navbar";

type License = {
	licenses: string;
	repository?: string;
	publisher?: string;
	email?: string;
};

export default function Home() {
	const licenses = licensesJson as Record<string, License>;
	return (
		<>
			<Navbar />
			<main className="mx-auto max-w-4xl px-4 py-8 sm:px-8">
				<GlassCard className="mb-6 p-6 sm:p-8">
					<h1 className="mb-3 text-2xl font-bold sm:text-3xl">
						ライセンス情報
					</h1>
					<p className="text-sm text-neutral-600 dark:text-neutral-300 sm:text-base">
						このアプリケーションで使用されている依存関係のライセンス情報を以下に示します。
					</p>
				</GlassCard>
				<ul className="space-y-3">
					{Object.entries(licenses).map(([packageName, details]) => (
						<li key={packageName} className="glass-surface rounded-2xl p-4">
							<div className="text-base font-semibold">{packageName}</div>
							<div className="mt-1 text-sm text-neutral-700 dark:text-neutral-300">
								<strong>ライセンス:</strong> {details.licenses}
							</div>
							{details.repository && (
								<div className="mt-1.5 break-all text-sm">
									<strong>リポジトリ:</strong>{" "}
									<a
										href={details.repository}
										target="_blank"
										rel="noreferrer"
										className="font-semibold text-primary hover:underline dark:text-emerald-400"
									>
										{details.repository}
									</a>
								</div>
							)}
						</li>
					))}
				</ul>
			</main>
		</>
	);
}
