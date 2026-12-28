import { KeyboardArrowDown, Repeat } from "@mui/icons-material";
import AddIcon from "@mui/icons-material/Add";
import CheckIcon from "@mui/icons-material/Check";
import YouTubeIcon from "@mui/icons-material/YouTube";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonGroup from "@mui/material/ButtonGroup";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import Portal from "@mui/material/Portal";
import Snackbar from "@mui/material/Snackbar";
import { useTheme } from "@mui/material/styles";
import Tooltip from "@mui/material/Tooltip";
import Image from "next/image";
import { useState } from "react";
import { useAppleMusic } from "@/contexts/AppleMusicContext";
import AppleMusicIcon from "@/icon/AppleMusicIcon";
import { type PlayerItem, PlayerType } from "./types";

type PlayerControlsProps = {
	isFullscreen: boolean;
	setIsFullscreen: (value: boolean) => void;
	playerType?: PlayerType;
	playerItem: PlayerItem;
	title?: string;
	repeat: boolean;
	setRepeat: (value: boolean) => void;
	width: number;
	isAudio: boolean;
	setIsAudio: (value: boolean) => void;
};

export default function PlayerControls({
	isFullscreen,
	setIsFullscreen,
	playerType,
	playerItem,
	title,
	repeat,
	setRepeat,
	width,
	isAudio,
	setIsAudio,
}: PlayerControlsProps) {
	const theme = useTheme();
	const musicKit = useAppleMusic();
	const [addingToLibrary, setAddingToLibrary] = useState(false);
	const [addedCatalogIds, setAddedCatalogIds] = useState<Set<string>>(
		() => new Set(),
	);
	const [feedback, setFeedback] = useState<{
		open: boolean;
		message: string;
		severity: "success" | "error";
	}>({ open: false, message: "", severity: "success" });

	if (!isFullscreen) return null;

	const catalogId = playerItem.catalogId;
	const isAlreadyInLibrary = Boolean(
		playerItem.isLibrary || (catalogId && addedCatalogIds.has(catalogId)),
	);
	const canAddToLibrary = Boolean(
		playerType === PlayerType.AppleMusic &&
			musicKit.instance?.isAuthorized &&
			!musicKit.instance?.previewOnly &&
			catalogId,
	);

	const handleAddToLibrary = async () => {
		const instance = musicKit.instance;
		if (!instance || !catalogId || addingToLibrary || isAlreadyInLibrary) {
			return;
		}
		setAddingToLibrary(true);
		try {
			await instance.api.music(
				"/v1/me/library",
				{ "ids[songs]": catalogId },
				{ fetchOptions: { method: "POST" } },
			);
			setAddedCatalogIds((prev) => {
				const next = new Set(prev);
				next.add(catalogId);
				return next;
			});
			setFeedback({
				open: true,
				message: `「${playerItem.title ?? "楽曲"}」をライブラリに追加しました`,
				severity: "success",
			});
		} catch (err) {
			console.error("Failed to add song to Apple Music library:", err);
			setFeedback({
				open: true,
				message: "ライブラリへの追加に失敗しました",
				severity: "error",
			});
		} finally {
			setAddingToLibrary(false);
		}
	};

	return (
		<Box
			sx={{
				display: "flex",
				alignContent: "left",
				flexShrink: 0,
				width: width,
				maxWidth: "100%",
				margin: "0 auto",
			}}
		>
			<Box sx={{ flexGrow: 0.02 }} />
			<IconButton sx={{ marginY: 1 }} onClick={() => setIsFullscreen(false)}>
				<KeyboardArrowDown sx={{ fontSize: "2rem" }} />
			</IconButton>
			<Box sx={{ flexGrow: 0.01 }} />

			{playerType === PlayerType.YouTube && (
				<>
					<IconButton
						sx={{ marginY: 1 }}
						component="a"
						href={`https://m.youtube.com/watch?v=${playerItem.mediaId}`}
						target="_blank"
					>
						<YouTubeIcon sx={{ fontSize: "1.5rem", color: "rgb(236,44,46)" }} />
					</IconButton>
					<Box sx={{ flexGrow: 0.015 }} />
					<IconButton
						sx={{ marginY: 1 }}
						component="a"
						href={`https://music.youtube.com/watch?v=${playerItem.mediaId}`}
						target="_blank"
					>
						<Image
							src="/ytm.png"
							alt="YouTube Music リンク"
							width={20}
							height={20}
							style={{ fontSize: "1.5rem" }}
						/>
					</IconButton>

					{playerItem.audioId &&
					playerItem.mediaId &&
					playerItem.audioId !== playerItem.mediaId ? (
						<Box
							sx={{
								display: "flex",
								flexDirection: "column",
								alignItems: "center",
								"& > *": {
									m: 2,
								},
							}}
						>
							<ButtonGroup variant="outlined" aria-label="Basic button group">
								<Button disabled={isAudio} onClick={() => setIsAudio(true)}>
									音声
								</Button>
								<Button disabled={!isAudio} onClick={() => setIsAudio(false)}>
									動画
								</Button>
							</ButtonGroup>
						</Box>
					) : null}
				</>
			)}

			{playerType === PlayerType.AppleMusic && (
				<>
					<IconButton
						sx={{ marginY: 1 }}
						component="a"
						href={
							playerItem.url ||
							`https://music.apple.com/jp/search?term=${encodeURIComponent(
								title ?? "",
							)}`
						}
						target="_blank"
						rel="noopener noreferrer"
						aria-label="Apple Musicで開く"
					>
						<AppleMusicIcon />
					</IconButton>

					{canAddToLibrary && (
						<Tooltip
							title={
								isAlreadyInLibrary ? "ライブラリに追加済み" : "ライブラリに追加"
							}
						>
							<Box
								component="span"
								sx={{
									display: "inline-flex",
									alignItems: "center",
								}}
							>
								<IconButton
									sx={{ marginY: 1 }}
									onClick={handleAddToLibrary}
									disabled={addingToLibrary || isAlreadyInLibrary}
									aria-label={
										isAlreadyInLibrary
											? "ライブラリに追加済み"
											: "ライブラリに追加"
									}
								>
									{addingToLibrary ? (
										<CircularProgress size={20} />
									) : isAlreadyInLibrary ? (
										<CheckIcon color="primary" />
									) : (
										<AddIcon />
									)}
								</IconButton>
							</Box>
						</Tooltip>
					)}
				</>
			)}

			<Box sx={{ flexGrow: 1 }} />
			<IconButton onClick={() => setRepeat(!repeat)}>
				<Repeat
					sx={{
						color: repeat ? theme.palette.primary.main : "",
						fontSize: "1.5rem",
					}}
				/>
			</IconButton>
			<Box sx={{ flexGrow: 0.02 }} />

			<Portal>
				<Snackbar
					open={feedback.open}
					autoHideDuration={3000}
					onClose={() => setFeedback((prev) => ({ ...prev, open: false }))}
					anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
					sx={{ zIndex: 2000 }}
				>
					<Alert
						onClose={() => setFeedback((prev) => ({ ...prev, open: false }))}
						severity={feedback.severity}
						variant="filled"
						sx={{ width: "100%" }}
					>
						{feedback.message}
					</Alert>
				</Snackbar>
			</Portal>
		</Box>
	);
}
