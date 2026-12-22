export type ChatMessageRole = "me" | "them";
export type ChatMessageKind = "text" | "image" | "audio";
export type MessageDeliveryStatus = "delivered" | "read";

export interface ChatMessage {
  id: string;
  from: ChatMessageRole;
  kind: ChatMessageKind;
  text?: string;
  image?: string;
  imageAlt?: string;
  seconds?: number;
  status?: MessageDeliveryStatus;
  fresh?: boolean;
}

export interface Conversation {
  id: string;
  name: string;
  avatar?: string;
  accent?: string;
  preview: string;
  timestamp: string;
  unread?: boolean;
  messages: ChatMessage[];
}

export interface MessagePhoto {
  id: string;
  src: string;
  alt: string;
  label: string;
}

export const MESSAGE_PHOTOS: readonly MessagePhoto[] = [
  {
    id: "desert-hills",
    src: "/messages/desert-hills.webp",
    alt: "Golden sandstone desert hills under a clear blue sky",
    label: "Desert overlook",
  },
  {
    id: "puzzle-photo",
    src: "/messages/puzzle-photo.webp",
    alt: "A colorful jigsaw puzzle half finished on a sunlit wooden table",
    label: "Puzzle table",
  },
];

export const MESSAGE_EMOJIS: readonly string[] = [
  "😀",
  "😂",
  "🥹",
  "😍",
  "🤩",
  "😎",
  "🤯",
  "😅",
  "🥳",
  "😴",
  "❤️",
  "👍",
  "🙌",
  "🔥",
  "✨",
  "🎉",
  "🎂",
  "🧩",
  "☀️",
  "🌵",
  "📷",
  "🎁",
  "🙏",
  "💬",
];

export const INITIAL_CONVERSATIONS: readonly Conversation[] = [
  {
    id: "orkun",
    name: "Orkun Kucuksevim",
    avatar: "/messages/avatar-orkun.webp",
    preview: "Looking forward to Friday!",
    timestamp: "Sunday",
    messages: [
      {
        id: "orkun-1",
        from: "them",
        kind: "text",
        text: "Did the family game night Friday, could we borrow the puzzle please?",
      },
      {
        id: "orkun-2",
        from: "me",
        kind: "text",
        text: "Like a jigsaw puzzle or the wood and metal brain teasers?",
      },
      {
        id: "orkun-3",
        from: "them",
        kind: "text",
        text: "Oh! 🧩 I forgot that you collect all kinds of puzzles",
      },
      {
        id: "orkun-4",
        from: "them",
        kind: "text",
        text: "Let's stick with the jigsaws for now",
      },
      {
        id: "orkun-5",
        from: "me",
        kind: "text",
        text: "Anytime, neighbor!",
      },
      {
        id: "orkun-6",
        from: "me",
        kind: "text",
        text: "I have the perfect puzzle for you to challenge the kids",
      },
      {
        id: "orkun-7",
        from: "me",
        kind: "image",
        image: "/messages/desert-hills.webp",
        imageAlt: "Golden sandstone desert hills under a clear blue sky",
      },
      {
        id: "orkun-8",
        from: "me",
        kind: "text",
        text: "But only if you carefully count all 1000 pieces before returning it 🧩",
      },
      {
        id: "orkun-9",
        from: "them",
        kind: "text",
        text: "Hmm. Maybe just a 500 piece one? 😅",
      },
      {
        id: "orkun-10",
        from: "them",
        kind: "text",
        text: "Or I can just put the kids on one?",
      },
      {
        id: "orkun-11",
        from: "me",
        kind: "text",
        text: "Come by if you want them",
        status: "read",
      },
      {
        id: "orkun-12",
        from: "them",
        kind: "text",
        text: "Thanks for the puzzles!",
      },
    ],
  },
  {
    id: "trev",
    name: "Trev Smith",
    avatar: "/messages/avatar-trev.webp",
    preview: "Gotcha covered!",
    timestamp: "Yesterday",
    unread: true,
    messages: [
      {
        id: "trev-1",
        from: "them",
        kind: "text",
        text: "Hey! Did you grab the charger from the kitchen?",
      },
      {
        id: "trev-2",
        from: "me",
        kind: "text",
        text: "Yep, it's in my bag.",
      },
      {
        id: "trev-3",
        from: "them",
        kind: "text",
        text: "Perfect. I'll swing by after work.",
      },
      {
        id: "trev-4",
        from: "me",
        kind: "text",
        text: "I can leave it with the front desk if that's easier.",
      },
      {
        id: "trev-5",
        from: "them",
        kind: "text",
        text: "Gotcha covered!",
      },
    ],
  },
  {
    id: "antonio",
    name: "Antonio Manriquez",
    avatar: "/messages/avatar-antonio.webp",
    preview: "Is your mind blown? 🤯",
    timestamp: "Sunday",
    messages: [
      {
        id: "antonio-1",
        from: "me",
        kind: "text",
        text: "Did you see the new puzzle box Orkun got?",
      },
      {
        id: "antonio-2",
        from: "them",
        kind: "text",
        text: "Somebody showed me the optical illusion printed on the lid.",
      },
      {
        id: "antonio-3",
        from: "me",
        kind: "text",
        text: "And?",
      },
      {
        id: "antonio-4",
        from: "them",
        kind: "text",
        text: "Is your mind blown? 🤯",
      },
    ],
  },
  {
    id: "hiker-neighbors",
    name: "Hiker Neighbors",
    avatar: "/messages/avatar-hikers.webp",
    preview: "Xiaomeng reacted ❤️ to “Guess who I ran into today?”",
    timestamp: "Sunday",
    messages: [
      {
        id: "hikers-1",
        from: "them",
        kind: "text",
        text: "Guess who I ran into today?",
      },
      {
        id: "hikers-2",
        from: "me",
        kind: "text",
        text: "No way — was it our old trail guide?",
      },
      {
        id: "hikers-3",
        from: "them",
        kind: "text",
        text: "The one and only! He's leading the ridge walk again next month.",
      },
    ],
  },
  {
    id: "xiaomeng",
    name: "Xiaomeng Zhong",
    avatar: "/messages/avatar-xiaomeng.webp",
    preview: "Now you've got me thinking about my next vacation",
    timestamp: "Sunday",
    messages: [
      {
        id: "xiaomeng-1",
        from: "them",
        kind: "text",
        text: "Just booked two days off in October.",
      },
      {
        id: "xiaomeng-2",
        from: "me",
        kind: "text",
        text: "Where are you thinking?",
      },
      {
        id: "xiaomeng-3",
        from: "them",
        kind: "text",
        text: "Somewhere with a lake and zero email.",
      },
      {
        id: "xiaomeng-4",
        from: "me",
        kind: "text",
        text: "That sounds perfect.",
      },
      {
        id: "xiaomeng-5",
        from: "them",
        kind: "text",
        text: "Now you've got me thinking about my next vacation",
      },
    ],
  },
  {
    id: "aileen-rich",
    name: "Aileen & Rich",
    avatar: "/messages/avatar-aileen-rich.webp",
    preview: "Hope the little ones aren't tiring you out!",
    timestamp: "Saturday",
    messages: [
      {
        id: "aileen-1",
        from: "them",
        kind: "text",
        text: "Quick update: the kids finally went down for a nap.",
      },
      {
        id: "aileen-2",
        from: "me",
        kind: "text",
        text: "A miracle!",
      },
      {
        id: "aileen-3",
        from: "them",
        kind: "text",
        text: "Hope the little ones aren't tiring you out!",
      },
    ],
  },
  {
    id: "jasmine",
    name: "Jasmine Garcia",
    avatar: "/messages/avatar-jasmine.webp",
    preview: "See you tomorrow!",
    timestamp: "Saturday",
    unread: true,
    messages: [
      {
        id: "jasmine-1",
        from: "them",
        kind: "text",
        text: "Dinner was so much fun tonight!",
      },
      {
        id: "jasmine-2",
        from: "me",
        kind: "text",
        text: "Still thinking about that mango sticky rice.",
      },
      {
        id: "jasmine-3",
        from: "them",
        kind: "text",
        text: "We have to go back soon. See you tomorrow!",
      },
    ],
  },
  {
    id: "nisha",
    name: "Nisha Kumar",
    avatar: "/messages/avatar-nisha.webp",
    preview: "Cool!... I'll be by just before 7 to drop off the birthday cake 🎂",
    timestamp: "Friday",
    messages: [
      {
        id: "nisha-1",
        from: "them",
        kind: "text",
        text: "I found the perfect cake for Saturday.",
      },
      {
        id: "nisha-2",
        from: "me",
        kind: "text",
        text: "You're a lifesaver!",
      },
      {
        id: "nisha-3",
        from: "them",
        kind: "text",
        text: "Cool!... I'll be by just before 7 to drop off the birthday cake 🎂",
      },
    ],
  },
];
