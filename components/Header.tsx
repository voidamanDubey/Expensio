"use client";

import { SignedIn, SignedOut, SignIn, SignInButton, UserButton } from "@clerk/nextjs";
import { Shield } from "lucide-react";
import Link from "next/link";
import React from "react";
import { Button } from "./ui/button";
import { usePathname } from "next/navigation";

const Header = () => {

  const pathname = usePathname();
  const isHomePage = pathname === '/';
  return (
    <div className={`p-4 flex justify-between items-center ${
      isHomePage ? "bg-blue-50" : "bg-white border-b border-blue-50"
    }`}>
      <Link href="/" className="flex items-center">
        <Shield className="w-6 h-6 text-blue-600 mr-2"></Shield>
        <h1 className="text-2xl font-semibold">Expensio</h1>
      </Link>

      <div className="flex items-center space-x-4">
      <SignedIn>
        <Link href='/receipts'>
          <Button variant="outline" className="cursor-pointer">My Receipts</Button>
        </Link>

        <Link href='/manage-plans'>
          <Button className="cursor-pointer">Manage Plan</Button>
        </Link>

        <UserButton />
      </SignedIn>

      <SignedOut>
        <SignInButton mode="modal">
          <Button className="cursor-pointer">LogIn</Button>
        </SignInButton>
      </SignedOut>
      </div>
    </div>
  );
};

export default Header;
