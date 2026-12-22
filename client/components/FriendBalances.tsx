import { Users, ArrowRight } from "lucide-react";
import Link from "next/link";

import { formatMoney } from "@/lib/currency";

import type {
  CounterpartyBalance,
} from "@/types/dashboard";

interface Props {
  balances: CounterpartyBalance[];
}

const avatarColors = [
  "#D5DFC7",
  "#E8D9C1",
  "#E1E8D7",
  "#E9D5C3",
];

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "?"
  );
}

export default function FriendBalances({
  balances,
}: Props) {
  const outstanding = balances.filter(
    (balance) =>
      balance.youOwePaise > 0 ||
      balance.youAreOwedPaise > 0
  );

  return (
    <section className="dashboard-panel border-beam">
      <div className="dashboard-panel-heading">
        <h2>People balances</h2>

        <span className="dashboard-count">
          {outstanding.length}
        </span>
      </div>

      {outstanding.length === 0 ? (
        <div className="dashboard-empty">
          <div className="empty-icon">
            <Users size={26} strokeWidth={1.5} />
          </div>

          <h3>You&apos;re all caught up</h3>

          <p>No outstanding balances.</p>
        </div>
      ) : (
        <div className="dashboard-record-list">
          {outstanding.map((balance, index) => {
            const name =
              balance.user?.fullname ??
              "Unknown member";

            return (
              <div
                key={balance.userId}
                className="dashboard-record-row"
              >
                <div
                  className="dashboard-person-avatar"
                  style={{
                    background:
                      avatarColors[
                        index % avatarColors.length
                      ],
                  }}
                >
                  {getInitials(name)}
                </div>

                <div className="dashboard-record-info">
                  <h3>{name}</h3>

                  <p>
                    {balance.user?.username
                      ? `@${balance.user.username}`
                      : "Group member"}
                  </p>
                </div>

                <div className="dashboard-record-amount">
                  {balance.youOwePaise > 0 && (
                    <div className="dashboard-debt">
                      <span>You owe</span>

                      <strong>
                        {formatMoney(
                          balance.youOwePaise
                        )}
                      </strong>
                    </div>
                  )}

                  {balance.youAreOwedPaise > 0 && (
                    <div className="dashboard-credit">
                      <span>Owes you</span>

                      <strong>
                        {formatMoney(
                          balance.youAreOwedPaise
                        )}
                      </strong>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Link
        href="/friends"
        className="dashboard-text-link"
      >
        View friends
        <ArrowRight size={15} />
      </Link>
    </section>
  );
}
