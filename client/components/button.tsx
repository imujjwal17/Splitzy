import React from "react";

type ButtonProps = {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
};

const Button = ({
  children,
  onClick,
  className = "",
  type = "button",
  disabled = false,
}: ButtonProps) => {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center text-white bg-[#8b5cf6] hover:bg-[#7c3aed] rounded-lg font-bold text-sm gap-1 px-4 py-2 transition-all ${className}`}
    >
      {children}
    </button>
  );
};

export default Button;
