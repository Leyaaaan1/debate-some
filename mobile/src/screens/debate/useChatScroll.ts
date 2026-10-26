import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import {
    Keyboard,
    ScrollView,
    type GestureResponderEvent,
    type LayoutChangeEvent,
    type NativeScrollEvent,
    type NativeSyntheticEvent,
} from "react-native";

const BOTTOM_THRESHOLD = 48; // px from the bottom that still counts as "at the bottom"
const TAP_MAX_MOVE = 10; // px a finger may move and still be a tap
const TAP_MAX_MS = 350; // longer than this is a press, e.g. selecting text
const TAP_COOLDOWN_MS = 400; // ignore a second tap right after a handled one

type Options = {
    /** Called for a real tap on the conversation area. */
    onTap?: () => void;
};

type TouchStart = { x: number; y: number; t: number; duringMomentum: boolean };

export function useChatScroll({ onTap }: Options = {}) {
    const ref = useRef<ComponentRef<typeof ScrollView>>(null);

    const follow = useRef(true); // keep the view on the latest message?
    const userDragging = useRef(false);
    const momentum = useRef(false);
    const animateNext = useRef(false); // animate only when a new item appears
    const frame = useRef<number | null>(null);

    const awayRef = useRef(false);
    const [away, setAway] = useState(false); // the user is reading older messages
    const [keyboardOpen, setKeyboardOpen] = useState(false);

    const touch = useRef<TouchStart | null>(null);
    const lastTap = useRef(0);
    const onTapRef = useRef(onTap);
    onTapRef.current = onTap;

    // One scroll per frame, however many size changes arrive.
    const scheduleScroll = useCallback(() => {
        if (frame.current !== null) return;
        frame.current = requestAnimationFrame(() => {
            frame.current = null;
            const animated = animateNext.current;
            animateNext.current = false;
            ref.current?.scrollToEnd({ animated });
        });
    }, []);

    const setAwayState = useCallback((next: boolean) => {
        if (awayRef.current === next) return;
        awayRef.current = next;
        setAway(next);
    }, []);

    /** Call when a new message or typing indicator appears, so that one scroll is animated. */
    const markNewItem = useCallback(() => {
        animateNext.current = true;
    }, []);

    /** Resume following and go to the latest message. */
    const followLatest = useCallback(() => {
        follow.current = true;
        animateNext.current = true;
        setAwayState(false);
        scheduleScroll();
    }, [scheduleScroll, setAwayState]);

    const onContentSizeChange = useCallback(() => {
        if (follow.current) scheduleScroll();
    }, [scheduleScroll]);

    // The viewport changed size: keyboard, rotation, split screen.
    const onLayout = useCallback(
        (_e: LayoutChangeEvent) => {
            if (follow.current) scheduleScroll();
        },
        [scheduleScroll]
    );

    const onScroll = useCallback(
        (e: NativeSyntheticEvent<NativeScrollEvent>) => {
            const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
            const distance = contentSize.height - layoutMeasurement.height - contentOffset.y;
            const atBottom = distance <= BOTTOM_THRESHOLD;

            // Only the user's own scrolling changes whether we follow. Our own scrolls do not.
            if (userDragging.current || momentum.current) follow.current = atBottom;
            setAwayState(!follow.current && !atBottom);
        },
        [setAwayState]
    );

    const onScrollBeginDrag = useCallback(() => {
        userDragging.current = true;
    }, []);
    const onScrollEndDrag = useCallback(() => {
        userDragging.current = false;
    }, []);
    const onMomentumScrollBegin = useCallback(() => {
        momentum.current = true;
    }, []);
    const onMomentumScrollEnd = useCallback(() => {
        momentum.current = false;
    }, []);

    // ----- Tap detection -----
    const onTouchStart = useCallback((e: GestureResponderEvent) => {
        const { pageX, pageY, touches } = e.nativeEvent;
        touch.current =
            touches && touches.length > 1
                ? null
                : { x: pageX, y: pageY, t: Date.now(), duringMomentum: momentum.current };
    }, []);

    const onTouchEnd = useCallback((e: GestureResponderEvent) => {
        const start = touch.current;
        touch.current = null;
        if (!start || start.duringMomentum || userDragging.current) return; // a scroll or a "stop" tap

        const { pageX, pageY } = e.nativeEvent;
        if (Math.hypot(pageX - start.x, pageY - start.y) > TAP_MAX_MOVE) return; // a drag

        const now = Date.now();
        if (now - start.t > TAP_MAX_MS) return; // a long press, e.g. selecting text
        if (now - lastTap.current < TAP_COOLDOWN_MS) return; // a rapid second tap
        lastTap.current = now;

        onTapRef.current?.();
    }, []);

    const onTouchCancel = useCallback(() => {
        touch.current = null;
    }, []);

    // ----- Keyboard -----
    useEffect(() => {
        const show = Keyboard.addListener("keyboardDidShow", () => {
            setKeyboardOpen(true);
            if (follow.current) scheduleScroll();
        });
        const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardOpen(false));
        return () => {
            show.remove();
            hide.remove();
        };
    }, [scheduleScroll]);

    // Cancel a scroll that is still waiting for the next frame.
    useEffect(
        () => () => {
            if (frame.current !== null) cancelAnimationFrame(frame.current);
        },
        []
    );

    return {
        ref,
        away,
        keyboardOpen,
        markNewItem,
        followLatest,
        // Spread these onto the ScrollView.
        scrollProps: {
            scrollEventThrottle: 16,
            onScroll,
            onContentSizeChange,
            onLayout,
            onScrollBeginDrag,
            onScrollEndDrag,
            onMomentumScrollBegin,
            onMomentumScrollEnd,
            onTouchStart,
            onTouchEnd,
            onTouchCancel,
        },
    };
}