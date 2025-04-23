import React from 'react';

type CardProps = {
  title: string;
  subtitle: string;
  amount: string | number;
  amountColor?: string;
  footer?: React.ReactNode;  // Changed to React.ReactNode to handle more complex footer content
  footerColor?: string;
};

const Card: React.FC<CardProps> = ({ title, subtitle, amount, amountColor = "text-white", footer, footerColor = "text-muted-foreground" }) => {
  return (
    <div className="bg-[#161616] p-5 rounded-2xl border border-[#2a2a2f] shadow">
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
