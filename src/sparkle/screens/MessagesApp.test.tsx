// @vitest-environment jsdom
import React from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MessagesApp } from "./MessagesApp";

class MockResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

function renderMessages() {
  render(<MessagesApp />);
  return {
    inbox: screen.getByRole("navigation", { name: "Conversations" }),
    thread: screen.getByTestId("messages-thread"),
  };
}

describe("MessagesApp", () => {
  beforeEach(() => {
    if (typeof globalThis.ResizeObserver === "undefined") {
      globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
    }
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("renders the iMessage-style inbox with Orkun selected and glass controls", () => {
    const { inbox, thread } = renderMessages();

    expect(within(inbox).getByRole("button", { name: /Orkun Kucuksevim/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(within(thread).getByText("Thanks for the puzzles!")).toBeInTheDocument();
    expect(
      within(thread).getByAltText("Golden sandstone desert hills under a clear blue sky"),
    ).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "Conversations" })).toBeInTheDocument();
    expect(screen.getByTestId("new-message-button")).toHaveClass("imsg-icon-btn");
    expect(screen.getByTestId("message-input")).toHaveAttribute("placeholder", "Message");
    expect(screen.getByRole("button", { name: "Video call Orkun Kucuksevim" })).toBeInTheDocument();
  });

  it("switches conversations and marks the opened thread as read", () => {
    const { inbox, thread } = renderMessages();
    const trevButton = within(inbox).getByRole("button", { name: /Trev Smith/ });

    expect(trevButton).toHaveAccessibleName(/Unread/);
    fireEvent.click(trevButton);

    expect(
      screen.getByRole("region", { name: "Conversation with Trev Smith" }),
    ).toBeInTheDocument();
    expect(thread).toHaveTextContent("Gotcha covered!");
    expect(within(inbox).getByRole("button", { name: /Trev Smith/ })).not.toHaveAccessibleName(
      /Unread/,
    );
    expect(within(inbox).getByRole("button", { name: /Trev Smith/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("filters conversations by search text and by unread state", () => {
    const { inbox } = renderMessages();
    const search = screen.getByTestId("conversation-search");

    fireEvent.change(search, { target: { value: "vacation" } });
    expect(within(inbox).getByRole("button", { name: /Xiaomeng Zhong/ })).toBeInTheDocument();
    expect(within(inbox).queryByRole("button", { name: /Trev Smith/ })).toBeNull();

    fireEvent.change(search, { target: { value: "not-in-any-thread" } });
    expect(within(inbox).getByText(/No results for/)).toBeInTheDocument();
    fireEvent.click(within(inbox).getByRole("button", { name: "Clear search" }));
    expect(within(inbox).getByRole("button", { name: /Trev Smith/ })).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("filter-button"));
    fireEvent.click(screen.getByTestId("filter-unread"));
    expect(within(inbox).getByRole("button", { name: /Trev Smith/ })).toBeInTheDocument();
    expect(within(inbox).getByRole("button", { name: /Jasmine Garcia/ })).toBeInTheDocument();
    expect(within(inbox).queryByRole("button", { name: /Orkun Kucuksevim/ })).toBeNull();
  });

  it("sends a message with Enter and updates its delivery receipt", () => {
    vi.useFakeTimers();
    const { inbox, thread } = renderMessages();
    const input = screen.getByTestId("message-input");

    fireEvent.change(input, { target: { value: "Count me in for Friday" } });
    fireEvent.keyDown(input, { key: "Enter", code: "Enter" });

    expect(input).toHaveValue("");
    expect(within(thread).getByText("Count me in for Friday")).toBeInTheDocument();
    expect(within(inbox).getByRole("button", { name: /Orkun Kucuksevim/ })).toHaveAccessibleName(
      /Count me in for Friday/,
    );

    const receiptsBefore = within(thread).getAllByTestId("read-receipt");
    expect(receiptsBefore.at(-1)).toHaveTextContent("Delivered");

    act(() => {
      vi.advanceTimersByTime(1400);
    });

    const receiptsAfter = within(thread).getAllByTestId("read-receipt");
    expect(receiptsAfter.at(-1)).toHaveTextContent("Read");
  });

  it("does not send while an IME composition is in progress", () => {
    const { thread } = renderMessages();
    const input = screen.getByTestId("message-input");

    fireEvent.change(input, { target: { value: "xin chào" } });
    fireEvent.keyDown(input, { key: "Enter", code: "Enter", isComposing: true });

    expect(input).toHaveValue("xin chào");
    expect(within(thread).queryByText("xin chào")).toBeNull();
  });

  it("attaches a photo and sends it as an image bubble", () => {
    const { thread } = renderMessages();

    fireEvent.click(screen.getByTestId("attach-button"));
    fireEvent.click(screen.getByTestId("attach-puzzle-photo"));
    expect(screen.getByTestId("attachment-preview")).toHaveTextContent("Ready to send");

    fireEvent.click(screen.getByTestId("send-button"));

    expect(screen.queryByTestId("attachment-preview")).toBeNull();
    expect(
      within(thread).getByAltText(
        "A colorful jigsaw puzzle half finished on a sunlit wooden table",
      ),
    ).toBeInTheDocument();
  });

  it("starts a new conversation from the compose panel", () => {
    const { inbox } = renderMessages();

    fireEvent.click(screen.getByTestId("new-message-button"));
    const recipientInput = screen.getByTestId("compose-input");
    fireEvent.change(recipientInput, { target: { value: "Maya Chen" } });
    fireEvent.click(screen.getByTestId("start-new-conversation"));

    expect(screen.getByRole("heading", { name: "Say hi to Maya Chen" })).toBeInTheDocument();
    expect(within(inbox).getByRole("button", { name: /Maya Chen/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(screen.queryByRole("dialog", { name: "New message" })).toBeNull();
  });

  it("records and sends a voice message, and closes popovers with Escape", () => {
    vi.useFakeTimers();
    const { thread } = renderMessages();

    fireEvent.click(screen.getByTestId("emoji-button"));
    expect(screen.getByRole("dialog", { name: "Emoji picker" })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Emoji picker" })).toBeNull();

    fireEvent.click(screen.getByTestId("record-button"));
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByText("Recording… 0:03")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("send-audio-button"));
    expect(within(thread).getByText("Audio message, 0:03")).toBeInTheDocument();
    expect(screen.queryByTestId("send-audio-button")).toBeNull();
  });
});
