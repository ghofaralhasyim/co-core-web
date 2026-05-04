import type { z } from "zod";

type FieldErrors<T> = Partial<Record<keyof T, string>>;

export function useZodForm<T extends Record<string, any>>(
    schema: z.ZodType<T>,
    initial: T,
    opts?: { debounceMs?: number }
) {
    const form = reactive({ ...initial }) as T;

    // use refs for maps to avoid Vue Reactive indexing issues with generics
    const touched = ref<Record<string, boolean>>({});
    const fieldErrors = ref<Record<string, string>>({});
    const timers = new Map<string, ReturnType<typeof setTimeout>>();
    const debounceMs = opts?.debounceMs ?? 300;

    const getFieldMessage = (field: string) => {
        const parsed = schema.safeParse(form);
        if (parsed.success) return "";

        const issue = parsed.error.issues.find((i) => i.path?.[0] === field);
        return issue?.message ?? "";
    };

    const validateField = <K extends keyof T>(field: K) => {
        const name = String(field);
        const msg = getFieldMessage(name);

        if (!msg) {
            delete fieldErrors.value[name];
            return true;
        }
        fieldErrors.value[name] = msg;
        return false;
    };

    const validateAll = () => {
        const parsed = schema.safeParse(form);
        if (parsed.success) {
            fieldErrors.value = {};
            return true;
        }

        const next: Record<string, string> = {};

        for (const issue of parsed.error.issues) {
            const k0 = issue.path?.[0];
            if (typeof k0 !== "string" && typeof k0 !== "number") continue;

            const key = String(k0);
            if (!next[key]) next[key] = issue.message; // first message per field
        }

        fieldErrors.value = next;

        for (const k of Object.keys(form as Record<string, unknown>)) {
            touched.value[k] = true;
        }

        return false;
    };

    const err = <K extends keyof T>(field: K) => {
        const name = String(field);
        if (!touched.value[name]) return "";
        return fieldErrors.value[name] ?? "";
    };

    const bind = <K extends keyof T>(field: K) => {
        const name = String(field);

        return {
            onInput: () => {
                touched.value[name] = true;
                const t = timers.get(name);
                if (t) clearTimeout(t);
                timers.set(name, setTimeout(() => validateField(field), debounceMs));
            },
            onBlur: () => {
                touched.value[name] = true;
                validateField(field);
            },
        };
    };

    const isValid = computed(() => schema.safeParse(form).success);

    return {
        form,
        err,
        bind,
        validateField,
        validateAll,
        isValid,
        // optional exposure
        touched,
        fieldErrors: fieldErrors as unknown as Ref<FieldErrors<T>>, // typed view
    };
}