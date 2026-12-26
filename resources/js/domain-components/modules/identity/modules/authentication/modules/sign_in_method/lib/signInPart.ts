import { inject, onBeforeUnmount } from 'vue';
import type { Component, InjectionKey } from 'vue';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

/**
 * What every method's part of the sign-in page is given. The page and its groups hold no method: they place the parts they are handed, by group, and give each
 * the same props. A part's own data is what its method registered on the server (`SignInRegistryWay.data`), already read by the part's `parse`.
 */
export type SignInPartProps<Data = unknown> = {
    /** The method's own data. */
    data: Data;
    /** The address typed in the email group; empty where the part is not in it. */
    email: string;
    /** Whether this is the first way of its group that takes the address: it carries the group's main button. The others are quiet. */
    primary: boolean;
    /** What the server refused at each field, by the field's name (`password`, `email`): a part shows its own beside its field. */
    errors?: Record<string, string>;
    /** Counts the server's answers: a part empties what must not be kept (a password) when one comes. */
    answerCount: number;
    componentEnvironment: ComponentEnvironment;
};

/** A method's part of the page: its key (the one it registers on the server), the component, and how it reads its data. */
export type SignInPart<Data = unknown> = {
    key: string;
    component: Component;
    /** The data of the way as this part needs it, or null when the server sent something else: the page then says so and shows no blank. */
    parse: (data: unknown) => Data | null;
};

/** Gives a method's part its type: the key, the component and the reader of its data. */
export function defineSignInPart<Data>(part: SignInPart<Data>): SignInPart<Data> {
    return part;
}

/** The parts of the page by method key. */
export type SignInParts = Record<string, SignInPart>;

/** What the email group offers the ways inside it. */
export type EmailGroupContext = {
    /** A way that sends the form (the one whose button is the main one) says what pressing it, or Enter in the address field, does. */
    onSubmit: (send: () => void) => () => void;
};

export const emailGroupKey: InjectionKey<EmailGroupContext> = Symbol('emailGroup');

/** For a part inside the email group: what the form does when it is sent. Removed when the part goes. */
export function useEmailGroupSubmit(send: () => void): void {
    const group = inject(emailGroupKey, null);
    if (!group) return;
    const remove = group.onSubmit(send);
    onBeforeUnmount(remove);
}

/** What the sign-up page offers the ways on it: the values their fields hold, by the name the server's form takes them under. */
export type SignUpFormContext = { fields: Record<string, string> };

export const signUpFormKey: InjectionKey<SignUpFormContext> = Symbol('signUpForm');

/** Where a way's part stands: the web's sign-in page, or the phone's. A part that sends something sends it to the place it is in. */
export type SignInPlace = 'web' | 'phone';

export const signInPlaceKey: InjectionKey<SignInPlace> = Symbol('signInPlace');
