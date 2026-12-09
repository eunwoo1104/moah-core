"use client";

import { useContext } from "react";

import { invalidateSession } from "@/utils/actions";
import { SessionContext } from "@/utils/contexts";
import { icons } from "@/utils/icons";

import { HeaderArea } from "./HeaderArea";

export function UserArea() {
  const sessionCtx = useContext(SessionContext);

  const logoutAction = async () => {
    await invalidateSession();
    sessionCtx?.setUser(null);
  };

  if (!sessionCtx?.user) {
    return (
      <HeaderArea className="md:w-fit">
        <p>This should not open...</p>
      </HeaderArea>
    );
  }

  return (
    <HeaderArea className="md:w-96">
      <div className="flex flex-row items-center">
        <div className="rounded-full level-3-bg flex justify-center items-center w-12 h-12">
          {icons.user /* TODO: show avatar image if set */}
        </div>
        <div className="ml-2">
          <p>{sessionCtx.user.nickname || sessionCtx.user.username}</p>
          <p className="subtext">@{sessionCtx.user.username}</p>
        </div>
      </div>
      <button
        className="clickable level-3-bg rounded-lg py-1 w-full text-center mt-2"
        onClick={logoutAction}
      >
        Logout
      </button>
    </HeaderArea>
  );
}
