"use client";

import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import LibraryMusicIcon from "@mui/icons-material/LibraryMusic";
import LinkIcon from "@mui/icons-material/Link";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import {
	Alert,
	Box,
	Button,
	CircularProgress,
	Dialog,
	DialogActions,
	DialogContent,
	IconButton,
	Stack,
	Typography,
} from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { useAppleMusic } from "@/contexts/AppleMusicContext";
import AppleMusicIcon from "@/icon/AppleMusicIcon";

const WELCOME_MODAL_STORAGE_KEY = "welcome";
const WELCOME_MODAL_VERSION: string = "2026/12/28";

const APPLE_MUSIC_FEATURES = [
	{
		icon: LibraryMusicIcon,
		title: "「Apple Music」タブが解放",
		description:
			"メンバーや関連アーティストの楽曲検索、あなたのライブラリ閲覧がサイト内で利用できます。",
	},
	{
		icon: PlayArrowIcon,
		title: "サイト内プレイヤーでそのまま再生",
		description:
			"ページを移動せずApple Musicの楽曲を直接再生したり、お気に入りをライブラリへ追加できます。",
	},
	{
		icon: LinkIcon,
		title: "リンク集からダイレクトに楽曲へ",
		description:
			"メンバーのリンク集にあるApple Musicボタンから、そのままアプリ内でディスコグラフィを開けます。",
	},
] as const;

function hasSeenWelcomeModal(): boolean {
	try {
		return (
			window.localStorage.getItem(WELCOME_MODAL_STORAGE_KEY) ===
			WELCOME_MODAL_VERSION
		);
	} catch {
		return false;
	}
}

function markWelcomeModalSeen(): void {
	try {
		window.localStorage.setItem(
			WELCOME_MODAL_STORAGE_KEY,
			WELCOME_MODAL_VERSION,
		);
	} catch {
		// プライベートブラウジング等でlocalStorageが利用できない場合は無視
	}
}

type WelcomeModalProps = {
	onNavigateToAppleMusic?: () => void;
};

export default function WelcomeModal({
	onNavigateToAppleMusic,
}: WelcomeModalProps) {
	const theme = useTheme();
	const musicKit = useAppleMusic();
	const [open, setOpen] = useState(false);
	const [isAuthorizing, setIsAuthorizing] = useState(false);
	const [hasSignedIn, setHasSignedIn] = useState(false);
	const [authError, setAuthError] = useState<string | null>(null);

	useEffect(() => {
		if (typeof window === "undefined") return;
		if (!hasSeenWelcomeModal()) {
			setOpen(true);
		}
	}, []);

	// サインイン状態の監視
	useEffect(() => {
		if (!musicKit.instance?.isAuthorized) return;
		markWelcomeModalSeen();
		if (isAuthorizing) {
			// モーダル内のサインイン操作によって認証が完了した場合
			setHasSignedIn(true);
			setIsAuthorizing(false);
		} else if (!hasSignedIn) {
			// もともとサインイン済みだった場合はモーダルを閉じる
			setOpen(false);
		}
	}, [musicKit.instance?.isAuthorized, isAuthorizing, hasSignedIn]);

	const handleClose = useCallback(() => {
		markWelcomeModalSeen();
		setOpen(false);
	}, []);

	const handleNavigateToAppleMusic = useCallback(() => {
		markWelcomeModalSeen();
		setOpen(false);
		onNavigateToAppleMusic?.();
	}, [onNavigateToAppleMusic]);

	const handleAppleMusicSignIn = useCallback(async () => {
		if (!musicKit.instance) return;
		setAuthError(null);
		setIsAuthorizing(true);
		try {
			await musicKit.instance.authorize();
			if (musicKit.instance.isAuthorized) {
				markWelcomeModalSeen();
				setHasSignedIn(true);
			}
		} catch {
			setAuthError(
				"Apple Musicへのサインインを完了できませんでした。もう一度お試しください。",
			);
		} finally {
			setIsAuthorizing(false);
		}
	}, [musicKit.instance]);

	const isDark = theme.palette.mode === "dark";
	const canSignIn = musicKit.isReady && Boolean(musicKit.instance);
	const primaryButtonBg = isDark ? "#FFFFFF" : "#111111";
	const primaryButtonColor = isDark ? "#000000" : "#FFFFFF";
	const primaryButtonHoverBg = isDark ? "#E0E0E0" : "#333333";

	return (
		<Dialog
			open={open}
			onClose={handleClose}
			maxWidth="sm"
			fullWidth
			aria-labelledby="welcome-modal-title"
			slotProps={{
				paper: {
					sx: {
						borderRadius: 3,
						backgroundImage: "none",
						overflow: "hidden",
					},
				},
			}}
		>
			<Box
				sx={{
					position: "relative",
					px: 3,
					pt: 3,
					pb: 2,
					background: isDark
						? `linear-gradient(135deg, ${alpha("#FFFFFF", 0.08)} 0%, ${alpha("#FFFFFF", 0.02)} 100%)`
						: `linear-gradient(135deg, ${alpha("#000000", 0.06)} 0%, ${alpha("#000000", 0.02)} 100%)`,
					borderBottom: `1px solid ${theme.palette.divider}`,
				}}
			>
				<IconButton
					aria-label="閉じる"
					onClick={handleClose}
					size="small"
					sx={{
						position: "absolute",
						top: 12,
						right: 12,
						color: "text.secondary",
					}}
				>
					<CloseIcon />
				</IconButton>

				<Stack direction="row" spacing={2} sx={{ alignItems: "center", pr: 4 }}>
					<Box
						sx={{
							flexShrink: 0,
							width: 52,
							height: 52,
							borderRadius: 2.5,
							overflow: "hidden",
							boxShadow: theme.shadows[2],
						}}
					>
						<Image
							src="/icon_border_radius.png"
							alt="ぷらそにかアーカイブス"
							width={52}
							height={52}
							priority
						/>
					</Box>
					<Box>
						<Typography
							id="welcome-modal-title"
							variant="h6"
							component="h2"
							sx={{ fontWeight: 700, lineHeight: 1.3 }}
						>
							ぷらそにかアーカイブスへようこそ！
						</Typography>
						<Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
							ぷらそにかの動画やメンバーの音楽をまとめて探せるファン制作アーカイブサイトです。
						</Typography>
					</Box>
				</Stack>
			</Box>

			<DialogContent sx={{ px: 3, pt: 2.5, pb: 1.5 }}>
				{hasSignedIn ? (
					<Box
						sx={{
							p: 2.5,
							borderRadius: 2.5,
							border: `1px solid ${alpha(theme.palette.text.primary, isDark ? 0.24 : 0.16)}`,
							bgcolor: alpha(theme.palette.text.primary, isDark ? 0.06 : 0.04),
							textAlign: "center",
						}}
					>
						<Box
							sx={{
								width: 48,
								height: 48,
								mx: "auto",
								mb: 1.5,
								borderRadius: "50%",
								bgcolor: theme.palette.text.primary,
								color: theme.palette.background.paper,
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
							}}
						>
							<CheckIcon fontSize="medium" />
						</Box>
						<Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
							Apple Music にサインインしました！
						</Typography>
						<Typography
							variant="body2"
							color="text.secondary"
							sx={{ mt: 0.75, lineHeight: 1.6 }}
						>
							「Apple
							Music」タブが解放されました。メンバーやアーティストの楽曲をサイト内プレイヤーでそのまま楽しめます。
						</Typography>
						{musicKit.instance?.previewOnly && (
							<Typography
								variant="caption"
								color="text.secondary"
								sx={{ display: "block", mt: 1.25 }}
							>
								※ Apple Music
								サブスクリプションに未加入のため、試聴再生となります。
							</Typography>
						)}
					</Box>
				) : (
					<>
						<Box
							sx={{
								p: 2,
								borderRadius: 2.5,
								border: `1px solid ${alpha(theme.palette.text.primary, isDark ? 0.2 : 0.14)}`,
								bgcolor: alpha(
									theme.palette.text.primary,
									isDark ? 0.05 : 0.03,
								),
							}}
						>
							<Stack
								direction="row"
								spacing={1}
								sx={{ alignItems: "center", mb: 1.5 }}
							>
								<AppleMusicIcon sx={{ fontSize: 22 }} />
								<Typography
									variant="subtitle1"
									sx={{ fontWeight: 700, color: "text.primary" }}
								>
									Apple Music にサインインして機能を拡張
								</Typography>
							</Stack>

							<Stack spacing={1.5}>
								{APPLE_MUSIC_FEATURES.map((feature) => {
									const Icon = feature.icon;
									return (
										<Stack
											key={feature.title}
											direction="row"
											spacing={1.5}
											sx={{ alignItems: "flex-start" }}
										>
											<Box
												sx={{
													mt: 0.25,
													p: 0.75,
													borderRadius: 1.5,
													bgcolor: alpha(
														theme.palette.text.primary,
														isDark ? 0.12 : 0.08,
													),
													color: "text.primary",
													display: "flex",
													alignItems: "center",
													justifyContent: "center",
													flexShrink: 0,
												}}
											>
												<Icon fontSize="small" />
											</Box>
											<Box>
												<Typography variant="body2" sx={{ fontWeight: 700 }}>
													{feature.title}
												</Typography>
												<Typography
													variant="caption"
													color="text.secondary"
													sx={{ display: "block", mt: 0.25, lineHeight: 1.5 }}
												>
													{feature.description}
												</Typography>
											</Box>
										</Stack>
									);
								})}
							</Stack>
						</Box>

						{(authError || musicKit.error) && (
							<Alert
								severity="warning"
								sx={{
									mt: 2,
									bgcolor: alpha(
										theme.palette.text.primary,
										isDark ? 0.08 : 0.05,
									),
									color: "text.primary",
									border: `1px solid ${alpha(theme.palette.text.primary, isDark ? 0.2 : 0.14)}`,
									"& .MuiAlert-icon": {
										color: "text.primary",
									},
								}}
							>
								{authError ??
									"現在Apple Musicの初期化に失敗しました。後から左上のメニューよりサインインをお試しください。"}
							</Alert>
						)}

						<Typography
							variant="caption"
							color="text.secondary"
							sx={{ display: "block", mt: 2, lineHeight: 1.6 }}
						>
							※ サインインは後から左上のメニューからも行えます。Apple Music
							のサブスクリプションに未加入の場合は試聴再生となります。
						</Typography>
					</>
				)}
			</DialogContent>

			<DialogActions
				sx={{
					px: 3,
					pt: 1,
					pb: 2.5,
					flexDirection: { xs: "column", sm: "row-reverse" },
					gap: 1,
					"& > :not(style) ~ :not(style)": {
						ml: 0,
					},
				}}
			>
				{hasSignedIn ? (
					<>
						<Button
							variant="contained"
							fullWidth
							onClick={handleNavigateToAppleMusic}
							startIcon={<AppleMusicIcon />}
							sx={{
								py: 1.1,
								fontWeight: 700,
								borderRadius: 2,
								bgcolor: primaryButtonBg,
								color: primaryButtonColor,
								"&:hover": {
									bgcolor: primaryButtonHoverBg,
								},
							}}
						>
							Apple Music タブへ移動
						</Button>
						<Button
							variant="text"
							color="inherit"
							fullWidth
							onClick={handleClose}
							sx={{
								py: 1,
								borderRadius: 2,
								color: "text.secondary",
							}}
						>
							このまま閉じる
						</Button>
					</>
				) : (
					<>
						<Button
							variant="contained"
							fullWidth
							disabled={!canSignIn || isAuthorizing}
							onClick={handleAppleMusicSignIn}
							startIcon={
								isAuthorizing || (!musicKit.isReady && !musicKit.error) ? (
									<CircularProgress size={18} color="inherit" />
								) : (
									<AppleMusicIcon />
								)
							}
							sx={{
								py: 1.1,
								fontWeight: 700,
								borderRadius: 2,
								bgcolor: primaryButtonBg,
								color: primaryButtonColor,
								"&:hover": {
									bgcolor: primaryButtonHoverBg,
								},
								"&.Mui-disabled": {
									bgcolor: alpha(primaryButtonBg, 0.35),
									color: alpha(primaryButtonColor, 0.7),
								},
							}}
						>
							{isAuthorizing
								? "サインイン中..."
								: !musicKit.isReady && !musicKit.error
									? "Apple Music を準備中..."
									: "Apple Music にサインイン"}
						</Button>
						<Button
							variant="text"
							color="inherit"
							fullWidth
							onClick={handleClose}
							sx={{
								py: 1,
								borderRadius: 2,
								color: "text.secondary",
							}}
						>
							サインインせずに始める
						</Button>
					</>
				)}
			</DialogActions>
		</Dialog>
	);
}
