import React from 'react';

type CardProps = {
  title: string;
  subtitle: string;
  amount: string | number;
  amountColor?: string;
  footer?: React.ReactNode;
  footerColor?: string;
};

const Card: React.FC<CardProps> = ({
  title,
  subtitle,
  amount,
  amountColor = "text-white",
  footer,
  footerColor = "text-muted-foreground",
}) => {
  return (
<div className="relative p-5 rounded-2xl border border-white/10 bg-gradient-to-br from-white/10 via-white/5 to-white/10 backdrop-blur-xl before:absolute before:inset-0 before:rounded-2xl before:border before:border-white/20 before:opacity-10 before:pointer-events-none transition-shadow duration-300">
      <h3 className="text-2xl font-bold mb-1 font-rubik">{title}</h3>
      <p className="text-sm text-gray-400 mb-1">{subtitle}</p>
      <div className={`text-3xl ${amountColor} font-bold`}>
        {amount}
      </div>
      {footer && <p className={`text-sm mt-2 ${footerColor}`}>{footer}</p>}
    </div>
  );
};

export default Card;
