import { Mail, MessageSquareWarning } from "lucide-react";

const formTemplate = `
【誤情報】
・対象のYouTubeのリンク
→
・対象のYouTubeのタイトル
→
・詳細
→


【バグ・不具合の報告】
・使用している端末名
→
・端末のOSバージョン
→
・使用しているブラウザ
→
・ブラウザのバージョン
→
・問題を再現する手順
→`;

export function ContactSection() {
	return (
		<div className="space-y-0.5 px-2">
			<a
				href="https://forms.gle/osqdRqh1MxWhA51A8"
				target="_blank"
				rel="noreferrer"
				className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition hover:bg-black/5 dark:hover:bg-white/10"
			>
				<Mail className="size-5 shrink-0 text-[#329ae5]" />
				<span>お問い合わせ</span>
			</a>

			<a
				href={`https://docs.google.com/forms/d/e/1FAIpQLScfUbL_mPDFJP921o6bjvGi8Dq0VeyhNDpySpHSF97ECwWr8w/viewform?usp=pp_url&entry.1432192910=${encodeURIComponent(formTemplate)}`}
				target="_blank"
				rel="noreferrer"
				className="flex items-start gap-3 rounded-2xl px-3 py-2.5 text-sm transition hover:bg-black/5 dark:hover:bg-white/10"
			>
				<MessageSquareWarning className="mt-0.5 size-5 shrink-0 text-[#a552f2]" />
				<div>
					<div className="font-medium">フィードバック</div>
					<div className="mt-0.5 whitespace-pre-line text-xs text-neutral-500 dark:text-neutral-400">
						{
							"バグ報告・誤情報の報告もこちらからお願いします。\n削除依頼もこちらからお願いします。"
						}
					</div>
				</div>
			</a>
		</div>
	);
}
