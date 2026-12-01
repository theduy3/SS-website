"use client";

import Image from "next/image";
import { useEffect, useId, useRef, type KeyboardEvent } from "react";
import { cyberMonday } from "@/lib/cyber-monday";
import styles from "./PopupCyberMonday.module.css";

export function PopupCyberMonday({
  locale,
  onClose,
}: {
  locale: keyof typeof cyberMonday.copy;
  onClose: () => void;
}) {
  const copy = cyberMonday.copy[locale];
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const directionsRef = useRef<HTMLAnchorElement>(null);
  const titleId = useId();
  const offerId = useId();
  const detailId = useId();
  const dateId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement;
    dialog.showModal();
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      dialog.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  function wrapFocus(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab") return;
    const focused = document.activeElement;
    if (event.shiftKey && focused === closeRef.current) {
      event.preventDefault();
      directionsRef.current?.focus();
    } else if (!event.shiftKey && focused === directionsRef.current) {
      event.preventDefault();
      closeRef.current?.focus();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={`${titleId} ${offerId}`}
      aria-describedby={`${detailId} ${dateId}`}
      onKeyDown={wrapFocus}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className={styles.card}>
        <button ref={closeRef} className={styles.close} type="button" aria-label={copy.close} onClick={onClose}>
          <span aria-hidden="true">×</span>
        </button>
        <div className={styles.art}>
          <Image src="/images/cyber-monday-gift-cards.jpg" alt="" fill unoptimized />
        </div>
        <div className={styles.panel}>
          <p className={styles.brand}>Sans Souci</p>
          <h2 className={styles.title} id={titleId}>{copy.title}</h2>
          <p className={styles.offer} id={offerId}>
            <span className={styles.amount}>{copy.amount}</span>{" "}
            <span className={styles.off}>{copy.off}</span>
          </p>
          <p className={styles.detail} id={detailId}>{copy.detail}</p>
          <p className={styles.date} id={dateId}>{copy.date}</p>
          <a
            ref={directionsRef}
            className={styles.directions}
            href={cyberMonday.mapsHref}
            target="_blank"
            rel="noopener noreferrer"
          >
            {copy.directions}
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </dialog>
  );
}
