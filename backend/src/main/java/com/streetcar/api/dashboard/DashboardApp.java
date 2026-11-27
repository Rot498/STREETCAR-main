package com.streetcar.api.dashboard;

import java.awt.BorderLayout;
import java.awt.Color;
import java.awt.Dimension;
import java.awt.Font;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.GridLayout;
import java.awt.RenderingHints;
import java.io.File;
import java.math.BigDecimal;
import java.text.NumberFormat;
import java.util.Locale;

import javax.swing.JFrame;
import javax.swing.JLabel;
import javax.swing.JPanel;
import javax.swing.JScrollPane;
import javax.swing.JTextArea;
import javax.swing.SwingUtilities;
import javax.swing.border.EmptyBorder;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/** Dashboard desktop Swing em Java. Lê a exportação JSON produzida pelo app/API. */
public class DashboardApp {
    private static final Color BG = new Color(22, 24, 31);
    private static final Color CARD = new Color(33, 35, 45);
    private static final Color ORANGE = new Color(255, 85, 0);
    private static final NumberFormat MONEY = NumberFormat.getCurrencyInstance(new Locale("pt", "BR"));

    public static void main(String[] args) throws Exception {
        String caminho = System.getenv("STREETCAR_EXPORTACAO");
File file = new File(caminho != null ? caminho : "dashboard/exportacao.json");
        JsonNode data = new ObjectMapper().readTree(file);
        SwingUtilities.invokeLater(() -> showDashboard(data, file));
    }

    private static void showDashboard(JsonNode data, File source) {
        JsonNode vehicles = data.path("veiculos");
        JsonNode reservations = data.has("reservas") ? data.path("reservas") : data.path("pedidos");
        int vehicleCount = vehicles.isArray() ? vehicles.size() : 0;
        int availableCount = 0;
        if (vehicles.isArray()) for (JsonNode v : vehicles) if (v.path("disponivel").asBoolean(true)) availableCount++;
        int reservationCount = reservations.isArray() ? reservations.size() : 0;
        BigDecimal total = BigDecimal.ZERO;
        java.util.Map<String, Integer> statuses = new java.util.LinkedHashMap<>();
        StringBuilder tableText = new StringBuilder("RESERVA             STATUS                      TOTAL\n");
        tableText.append("-------------------------------------------------------------\n");
        if (reservations.isArray()) {
            for (JsonNode r : reservations) {
                total = total.add(r.path("total").decimalValue());
                String status = r.path("status").asText("PENDENTE");
                statuses.put(status, statuses.getOrDefault(status, 0) + 1);
                String id = r.path("id").asText("-");
                tableText.append(String.format("%-19s %-27s %s%n", "#" + id, status, MONEY.format(r.path("total").decimalValue())));
            }
        }

        JFrame frame = new JFrame("StreetCar | Dashboard de Locações");
        frame.setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        frame.setSize(1000, 680);
        frame.setLocationRelativeTo(null);
        frame.getContentPane().setBackground(BG);
        JPanel root = new JPanel(new BorderLayout(18, 18)); root.setBackground(BG); root.setBorder(new EmptyBorder(22, 22, 22, 22));
        JLabel title = new JLabel("Dashboard StreetCar"); title.setForeground(Color.WHITE); title.setFont(new Font("Arial", Font.BOLD, 26));
        JLabel subtitle = new JLabel("Dados importados de: " + source.getPath()); subtitle.setForeground(new Color(150, 155, 167));
        JPanel heading = new JPanel(new GridLayout(2, 1, 0, 4)); heading.setOpaque(false); heading.add(title); heading.add(subtitle);
        root.add(heading, BorderLayout.NORTH);

        JPanel body = new JPanel(new BorderLayout(18, 18)); body.setOpaque(false);
        JPanel metrics = new JPanel(new GridLayout(1, 4, 12, 0)); metrics.setOpaque(false);
        metrics.add(metric("Veículos cadastrados", String.valueOf(vehicleCount)));
        metrics.add(metric("Veículos disponíveis", String.valueOf(availableCount)));
        metrics.add(metric("Reservas / pedidos", String.valueOf(reservationCount)));
        metrics.add(metric("Valor total das reservas", MONEY.format(total)));
        JPanel upper = new JPanel(new BorderLayout()); upper.setOpaque(false); upper.add(metrics, BorderLayout.NORTH);
        body.add(upper, BorderLayout.NORTH);

        JPanel center = new JPanel(new GridLayout(1, 2, 14, 0)); center.setOpaque(false);
        JPanel chartCard = panelCard("Reservas por status"); chartCard.add(new StatusChart(statuses), BorderLayout.CENTER);
        JPanel tableCard = panelCard("Detalhamento das reservas");
        JTextArea table = new JTextArea(tableText.toString()); table.setEditable(false); table.setBackground(CARD); table.setForeground(new Color(220, 222, 230)); table.setFont(new Font(Font.MONOSPACED, Font.PLAIN, 12));
        tableCard.add(new JScrollPane(table), BorderLayout.CENTER);
        center.add(chartCard); center.add(tableCard); body.add(center, BorderLayout.CENTER);
        JLabel footer = new JLabel("Fonte: exportação JSON do STREETCAR. Indicadores calculados a partir dos dados importados."); footer.setForeground(new Color(130, 135, 146));
        root.add(body, BorderLayout.CENTER); root.add(footer, BorderLayout.SOUTH);
        frame.setContentPane(root); frame.setVisible(true);
    }

    private static JPanel metric(String label, String value) {
        JPanel panel = new JPanel(new GridLayout(2, 1, 0, 10)); panel.setBackground(CARD); panel.setBorder(new EmptyBorder(18, 16, 18, 16));
        JLabel l = new JLabel(label); l.setForeground(new Color(155, 160, 172)); l.setFont(new Font("Arial", Font.PLAIN, 12));
        JLabel v = new JLabel(value); v.setForeground(ORANGE); v.setFont(new Font("Arial", Font.BOLD, 21)); panel.add(l); panel.add(v); return panel;
    }
    private static JPanel panelCard(String title) {
        JPanel p = new JPanel(new BorderLayout(8, 8)); p.setBackground(CARD); p.setBorder(new EmptyBorder(14, 14, 14, 14));
        JLabel label = new JLabel(title); label.setForeground(Color.WHITE); label.setFont(new Font("Arial", Font.BOLD, 15)); p.add(label, BorderLayout.NORTH); return p;
    }
    private static class StatusChart extends JPanel {
        private final java.util.Map<String,Integer> values;
        StatusChart(java.util.Map<String,Integer> values) { this.values=values; setBackground(CARD); setPreferredSize(new Dimension(380, 330)); }
        @Override protected void paintComponent(Graphics g) {
            super.paintComponent(g); Graphics2D g2=(Graphics2D)g.create(); g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING,RenderingHints.VALUE_ANTIALIAS_ON);
            if(values.isEmpty()){g2.setColor(Color.LIGHT_GRAY);g2.drawString("Nenhuma reserva encontrada no JSON.",20,35);g2.dispose();return;}
            int max=values.values().stream().mapToInt(Integer::intValue).max().orElse(1); int y=35; int width=Math.max(80,getWidth()-160);
            for(var entry:values.entrySet()) { g2.setColor(new Color(75,80,94));g2.fillRoundRect(15,y,width,23,8,8); int bar=(int)(width*(entry.getValue()/(double)max)); g2.setColor(ORANGE);g2.fillRoundRect(15,y,bar,23,8,8);g2.setColor(Color.WHITE);g2.drawString(entry.getKey()+"  ("+entry.getValue()+")",15,y+42);y+=72; }
            g2.dispose();
        }
    }
}
