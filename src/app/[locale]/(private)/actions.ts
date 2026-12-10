"use server";

import {userById, updateUser} from "@/app/api/userApi";
import {UserUpdate} from "@/types/models/user";
import {userSummary} from "@/app/api/summaryApi";

export async function userByIdAct() {
    const result = await userById();
    if ("error" in result) {
        throw new Error(result.error)
    }

    return result;
}


export async function userSummaryAct() {
    const result = await userSummary();
    if ("error" in result) {
        throw new Error(result.error)
    }
    return result;
}
