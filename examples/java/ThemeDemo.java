package demo;

import java.util.List;
import java.util.stream.Collectors;

/**
 * TraeCodeTheme demo — Java syntax on the Trae Deep Blue palette.
 *
 * @author wangbz73
 * @see <a href="https://github.com/wangbz73/TraeCodeTheme">TraeCodeTheme</a>
 */
@FunctionalInterface
interface PriceRule {
    double apply(double price);
}

public class ThemeDemo {
    public static final String THEME = "TraeCodeTheme";
    private static final double TAX_RATE = 0.08;
    private final List<String> languages = List.of("Java", "Kotlin", "TypeScript", "Python");
    private boolean enabled = true;

    // Keywords are violet, types are cyan, functions are peach.
    public List<String> describe(final int limit) {
        return languages.stream()
                .filter(language -> language.length() <= limit)
                .map(language -> switch (language) {
                    case "Java" -> "JVM • " + language;
                    case "Kotlin" -> "KMP • " + language;
                    default -> "Trae Code • " + language;
                })
                .collect(Collectors.toList());
    }

    public static void main(String[] args) {
        ThemeDemo demo = new ThemeDemo();
        double total = 129.90 * (1 + TAX_RATE);
        System.out.printf("%s %.2f%n", THEME, total); // 129.90 → 140.29
        demo.describe(8).forEach(System.out::println);
    }
}
