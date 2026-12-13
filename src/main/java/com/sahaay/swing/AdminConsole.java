package com.sahaay.swing;

import com.sahaay.service.AdminService;
import com.sahaay.service.CatalogService;
import com.sahaay.util.Fmt;

import javax.swing.BorderFactory;
import javax.swing.JButton;
import javax.swing.JFrame;
import javax.swing.JLabel;
import javax.swing.JPanel;
import javax.swing.JScrollPane;
import javax.swing.JTable;
import javax.swing.SwingUtilities;
import javax.swing.UIManager;
import javax.swing.table.DefaultTableModel;
import java.awt.BorderLayout;
import java.awt.FlowLayout;
import java.awt.GridLayout;
import java.util.List;
import java.util.Map;

/**
 * Desktop admin console. Shows the same statistics, inventory and campaigns as the web admin
 * dashboard, read from the same database through the same service classes.
 * Run with the database running: see README for the classpath command.
 */
public final class AdminConsole extends JFrame {
    private static final long serialVersionUID = 1L;

    private final JLabel donorsLabel = new JLabel("-");
    private final JLabel volunteersLabel = new JLabel("-");
    private final JLabel donationsLabel = new JLabel("-");
    private final JLabel cashLabel = new JLabel("-");
    private final JLabel pendingLabel = new JLabel("-");
    private final JLabel lowStockLabel = new JLabel("-");
    private final DefaultTableModel inventoryModel =
            new DefaultTableModel(new Object[] {"Item", "Category", "Quantity", "Unit", "Status", "Warehouse"}, 0);
    private final DefaultTableModel campaignModel =
            new DefaultTableModel(new Object[] {"Campaign", "Organization", "Target", "Raised", "Progress %", "Status"}, 0);

    public AdminConsole() {
        super("Sahaay Admin Console");
        setDefaultCloseOperation(EXIT_ON_CLOSE);
        setLayout(new BorderLayout(10, 10));

        JPanel stats = new JPanel(new GridLayout(2, 3, 8, 8));
        stats.setBorder(BorderFactory.createEmptyBorder(10, 10, 0, 10));
        addStat(stats, "Active donors", donorsLabel);
        addStat(stats, "Volunteers", volunteersLabel);
        addStat(stats, "Donations", donationsLabel);
        addStat(stats, "Cash raised (INR)", cashLabel);
        addStat(stats, "Open needs", pendingLabel);
        addStat(stats, "Low-stock items", lowStockLabel);
        add(stats, BorderLayout.NORTH);

        JTable inventory = new JTable(inventoryModel);
        JTable campaigns = new JTable(campaignModel);
        JPanel tables = new JPanel(new GridLayout(2, 1, 0, 10));
        tables.add(titled(new JScrollPane(inventory), "Inventory"));
        tables.add(titled(new JScrollPane(campaigns), "Campaigns"));
        add(tables, BorderLayout.CENTER);

        JButton refresh = new JButton("Refresh");
        refresh.addActionListener(e -> load());
        JPanel bottom = new JPanel(new FlowLayout(FlowLayout.RIGHT));
        bottom.add(refresh);
        add(bottom, BorderLayout.SOUTH);

        setSize(980, 680);
        setLocationRelativeTo(null);
        load();
    }

    private static void addStat(JPanel panel, String title, JLabel value) {
        JPanel box = new JPanel(new BorderLayout());
        box.setBorder(BorderFactory.createTitledBorder(title));
        value.setFont(value.getFont().deriveFont(20f));
        box.add(value, BorderLayout.CENTER);
        panel.add(box);
    }

    private static JPanel titled(JScrollPane pane, String title) {
        JPanel p = new JPanel(new BorderLayout());
        p.setBorder(BorderFactory.createTitledBorder(title));
        p.add(pane, BorderLayout.CENTER);
        return p;
    }

    private void load() {
        try {
            Map<String, Object> stats = AdminService.stats();
            donorsLabel.setText(String.valueOf(stats.get("totalDonors")));
            volunteersLabel.setText(String.valueOf(stats.get("totalVolunteers")));
            donationsLabel.setText(String.valueOf(stats.get("totalDonations")));
            cashLabel.setText(String.format("%,.0f", Fmt.dbl(stats.get("totalCashRaised"))));
            pendingLabel.setText(String.valueOf(stats.get("pendingRequirements")));
            lowStockLabel.setText(String.valueOf(stats.get("lowStockItems")));

            inventoryModel.setRowCount(0);
            for (Map<String, Object> i : CatalogService.inventory()) {
                inventoryModel.addRow(new Object[] {
                    i.get("itemName"), i.get("category"), Fmt.num(Fmt.dbl(i.get("quantity"))), i.get("unit"),
                    i.get("stockStatus"), i.get("warehouseName")});
            }

            campaignModel.setRowCount(0);
            List<Map<String, Object>> camps = CatalogService.campaigns();
            for (Map<String, Object> c : camps) {
                campaignModel.addRow(new Object[] {
                    c.get("name"), c.get("orgName"), Fmt.num(Fmt.dbl(c.get("targetAmount"))),
                    Fmt.num(Fmt.dbl(c.get("raisedAmount"))), c.get("progressPercent"), c.get("status")});
            }
        } catch (RuntimeException ex) {
            javax.swing.JOptionPane.showMessageDialog(this,
                    "Could not load data. Check that MySQL is running and db.properties is correct.\n\n" + ex.getMessage(),
                    "Database error", javax.swing.JOptionPane.ERROR_MESSAGE);
        }
    }

    public static void main(String[] args) {
        SwingUtilities.invokeLater(() -> {
            try {
                UIManager.setLookAndFeel(UIManager.getSystemLookAndFeelClassName());
            } catch (Exception ignored) {
                // use the default look and feel
            }
            new AdminConsole().setVisible(true);
        });
    }
}
