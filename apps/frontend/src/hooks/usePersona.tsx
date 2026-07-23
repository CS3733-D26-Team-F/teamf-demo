import { useState } from "react";

type Persona = "Admin" | "Business Analyst" | "Underwriter" | "Actuarial Analyst" | "EXL Operations" | null;

const PERSONA_VALUES: Exclude<Persona, null>[] = ["Admin", "Business Analyst", "Underwriter", "Actuarial Analyst", "EXL Operations"];

function asPersona(value: string | null): Persona {
    if (value && PERSONA_VALUES.includes(value as Exclude<Persona, null>)) {
        return value as Exclude<Persona, null>;
    }
    return null;
}

export const usePersona = (): Persona => {
    const [persona] = useState<Persona>(asPersona(localStorage.getItem("persona")));
    return persona;
};
